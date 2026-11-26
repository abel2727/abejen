import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { canAccessLiveClass, getViewer } from "@/lib/live";

type Params = { params: Promise<{ liveId: string }> };

const sendSchema = z.object({ text: z.string().trim().min(1).max(500) });

// Simple per-instance throttle to stop chat spam (1 message / 2s per user).
const lastSent = new Map<string, number>();

export async function GET(req: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });

  const { liveId } = await params;
  const after = new URL(req.url).searchParams.get("after");

  const liveClass = await db.liveClass.findUnique({
    where: { id: liveId },
    select: { status: true, courseId: true },
  });
  if (!liveClass) return new NextResponse("Not found", { status: 404 });
  if (!(await canAccessLiveClass(liveClass, viewer))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const messages = await db.liveClassMessage.findMany({
    where: {
      liveClassId: liveId,
      ...(after ? { createdAt: { gt: new Date(after) } } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: after ? 100 : 200,
    select: { id: true, userName: true, text: true, isTeacher: true, createdAt: true, userId: true },
  });

  return NextResponse.json({
    status: liveClass.status,
    messages: messages.map(({ userId, ...m }) => ({ ...m, mine: userId === viewer.userId })),
  });
}

export async function POST(req: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });

  const { liveId } = await params;
  const parsed = sendSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Message is empty or too long." }, { status: 400 });

  const liveClass = await db.liveClass.findUnique({
    where: { id: liveId },
    select: { status: true, courseId: true },
  });
  if (!liveClass) return new NextResponse("Not found", { status: 404 });
  if (liveClass.status === "ENDED") return NextResponse.json({ error: "Class has ended." }, { status: 410 });
  if (!(await canAccessLiveClass(liveClass, viewer))) return new NextResponse("Forbidden", { status: 403 });

  const now = Date.now();
  if (!viewer.isTeacher && now - (lastSent.get(viewer.userId) ?? 0) < 2000) {
    return NextResponse.json({ error: "Slow down a little 🙂" }, { status: 429 });
  }
  lastSent.set(viewer.userId, now);

  const message = await db.liveClassMessage.create({
    data: {
      liveClassId: liveId,
      userId: viewer.userId,
      userName: viewer.isTeacher ? `${viewer.name} (Teacher)` : viewer.name,
      text: parsed.data.text,
      isTeacher: viewer.isTeacher,
    },
    select: { id: true, userName: true, text: true, isTeacher: true, createdAt: true },
  });

  return NextResponse.json({ ...message, mine: true }, { status: 201 });
}
