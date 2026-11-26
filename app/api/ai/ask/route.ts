import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AllProvidersFailedError,
  ChatMessage,
  ContentPart,
  hasAnyProvider,
  sseToTextStream,
  streamChatWithFallback,
} from "@/lib/ai/providers";
import { consumeAiQuota, getAiUsageToday, TUTOR_SYSTEM_PROMPT } from "@/lib/ai/tutor";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // after base64 decode
const MAX_HISTORY = 12;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(6000),
  // data URL (data:image/jpeg;base64,...) — only allowed on user messages
  image: z.string().startsWith("data:image/").optional(),
});

const bodySchema = z.object({
  subject: z.string().max(60).optional(),
  messages: z.array(messageSchema).min(1).max(40),
});

function approxDataUrlBytes(dataUrl: string) {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.floor((base64.length * 3) / 4);
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const usage = await getAiUsageToday(userId);
  return NextResponse.json({ ...usage, configured: hasAnyProvider() });
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const last = parsed.messages[parsed.messages.length - 1];
  if (last.role !== "user" || (!last.content.trim() && !last.image)) {
    return NextResponse.json({ error: "Please type a question or add a picture." }, { status: 400 });
  }

  for (const m of parsed.messages) {
    if (m.image && approxDataUrlBytes(m.image) > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "That picture is too big. Please use a smaller photo." }, { status: 413 });
    }
  }

  const user = await currentUser();
  const isTeacher = user?.publicMetadata?.role === "admin";

  const quota = await consumeAiQuota(userId, isTeacher);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: "You've reached today's question limit. Come back tomorrow — great work studying today! 🌟" },
      { status: 429 }
    );
  }

  // Keep the recent conversation. Only the most recent image is sent to the
  // model (older images are replaced by a note) to keep requests small.
  const recent = parsed.messages.slice(-MAX_HISTORY);
  const lastImageIndex = recent.map((m) => !!m.image).lastIndexOf(true);

  const history: ChatMessage[] = recent.map((m, i) => {
    if (m.role === "user" && m.image && i === lastImageIndex) {
      const parts: ContentPart[] = [
        { type: "text", text: m.content.trim() || "Please help me with the question in this picture." },
        { type: "image_url", image_url: { url: m.image } },
      ];
      return { role: "user", content: parts };
    }
    const note = m.image ? "\n[The student shared a picture earlier.]" : "";
    return { role: m.role, content: (m.content || "") + note };
  });

  const system =
    TUTOR_SYSTEM_PROMPT +
    (parsed.subject ? `\n\nThe student selected the subject: ${parsed.subject}.` : "") +
    (user?.firstName ? `\nThe student's first name is ${user.firstName}.` : "");

  try {
    const { response, provider, model } = await streamChatWithFallback([
      { role: "system", content: system },
      ...history,
    ]);

    return new Response(sseToTextStream(response.body!), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-AI-Provider": provider.id,
        "X-AI-Model": model,
        "X-AI-Remaining": String(quota.remaining),
      },
    });
  } catch (err) {
    if (err instanceof AllProvidersFailedError) {
      console.error(err.message);
      return NextResponse.json(
        { error: "Abejen AI is busy right now. Please try again in a minute." },
        { status: 503 }
      );
    }
    console.error("AI ask error", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
