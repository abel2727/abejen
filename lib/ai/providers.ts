/**
 * Abejen AI pipeline — free AI model providers with automatic fallback.
 *
 * Every provider below exposes an OpenAI-compatible `/chat/completions`
 * endpoint, so one client works for all of them. Providers are tried in
 * order (AI_PROVIDER_ORDER); if one fails (rate limit, outage, missing key)
 * the next one is used. Only providers with an API key set are used.
 *
 *  - Gemini (Google AI Studio free tier)  — text + images
 *  - Groq (free tier)                     — text + images (Llama 4 vision)
 *  - OpenRouter (":free" models)          — text + images
 *
 * Model names change often, so each one can be overridden with an env var.
 */

export type ChatRole = "system" | "user" | "assistant";

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatMessage = {
  role: ChatRole;
  content: string | ContentPart[];
};

export type ProviderId = "gemini" | "groq" | "openrouter";

type ProviderConfig = {
  id: ProviderId;
  label: string;
  baseUrl: string;
  apiKey: string | undefined;
  textModel: string;
  visionModel: string;
  extraHeaders?: Record<string, string>;
};

function getProviders(): ProviderConfig[] {
  const all: Record<ProviderId, ProviderConfig> = {
    gemini: {
      id: "gemini",
      label: "Google Gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      apiKey: process.env.GEMINI_API_KEY,
      textModel: process.env.GEMINI_MODEL || "gemini-flash-latest",
      visionModel: process.env.GEMINI_VISION_MODEL || process.env.GEMINI_MODEL || "gemini-flash-latest",
    },
    groq: {
      id: "groq",
      label: "Groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: process.env.GROQ_API_KEY,
      textModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      visionModel: process.env.GROQ_VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct",
    },
    openrouter: {
      id: "openrouter",
      label: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
      // "openrouter/free" routes to a currently-available free model that
      // supports the request (including image input).
      textModel: process.env.OPENROUTER_MODEL || "openrouter/free",
      visionModel: process.env.OPENROUTER_VISION_MODEL || process.env.OPENROUTER_MODEL || "openrouter/free",
      extraHeaders: {
        "HTTP-Referer": process.env.NEXT_PUBLIC_BASE_URL || "https://abejen.et",
        "X-Title": "Abejen",
      },
    },
  };

  const order = (process.env.AI_PROVIDER_ORDER || "gemini,groq,openrouter")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is ProviderId => s in all);

  return order.map((id) => all[id]).filter((p) => !!p.apiKey);
}

export function hasAnyProvider() {
  return getProviders().length > 0;
}

function messagesHaveImage(messages: ChatMessage[]) {
  return messages.some(
    (m) => Array.isArray(m.content) && m.content.some((p) => p.type === "image_url")
  );
}

export class AllProvidersFailedError extends Error {
  constructor(public attempts: { provider: string; error: string }[]) {
    super(
      "All AI providers failed: " +
        attempts.map((a) => `${a.provider}: ${a.error}`).join(" | ")
    );
  }
}

/**
 * Calls providers in order with streaming enabled and returns the first
 * successful upstream Response (SSE body) plus which provider answered.
 * Fallback happens only before any bytes are streamed to the student.
 */
export async function streamChatWithFallback(
  messages: ChatMessage[],
  opts: { maxTokens?: number; temperature?: number; signal?: AbortSignal } = {}
): Promise<{ response: Response; provider: ProviderConfig; model: string }> {
  const providers = getProviders();
  if (providers.length === 0) {
    throw new AllProvidersFailedError([
      { provider: "config", error: "No AI provider API key is configured" },
    ]);
  }

  const needsVision = messagesHaveImage(messages);
  const attempts: { provider: string; error: string }[] = [];

  for (const provider of providers) {
    const model = needsVision ? provider.visionModel : provider.textModel;
    try {
      const response = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.apiKey}`,
          ...provider.extraHeaders,
        },
        body: JSON.stringify({
          model,
          messages,
          stream: true,
          max_tokens: opts.maxTokens ?? 1500,
          // Newer Gemini models deprecate sampling params; keep thinking short
          // so the student gets a quick answer.
          ...(provider.id === "gemini"
            ? { reasoning_effort: "low" }
            : { temperature: opts.temperature ?? 0.4 }),
        }),
        signal: opts.signal ?? AbortSignal.timeout(45_000),
      });

      if (!response.ok || !response.body) {
        const text = await response.text().catch(() => "");
        attempts.push({
          provider: provider.id,
          error: `${response.status} ${text.slice(0, 200)}`,
        });
        continue;
      }

      return { response, provider, model };
    } catch (err) {
      attempts.push({
        provider: provider.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  throw new AllProvidersFailedError(attempts);
}

/**
 * Turns an OpenAI-style SSE stream into a plain text stream of the answer.
 */
export function sseToTextStream(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let newlineIndex: number;
          while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") continue;
            try {
              const json = JSON.parse(data);
              const delta: string | undefined = json.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {
              // ignore keep-alive / partial lines
            }
          }
        }
      } catch (err) {
        controller.enqueue(
          encoder.encode("\n\n_(The answer was interrupted. Please try again.)_")
        );
        console.error("AI stream error", err);
      } finally {
        controller.close();
      }
    },
  });
}

/**
 * Non-streaming variant (used by the Telegram bot). Returns the full answer text.
 */
export async function completeChatWithFallback(
  messages: ChatMessage[],
  opts: { maxTokens?: number; temperature?: number } = {}
): Promise<{ text: string; provider: ProviderId; model: string }> {
  const providers = getProviders();
  if (providers.length === 0) {
    throw new AllProvidersFailedError([
      { provider: "config", error: "No AI provider API key is configured" },
    ]);
  }

  const needsVision = messagesHaveImage(messages);
  const attempts: { provider: string; error: string }[] = [];

  for (const provider of providers) {
    const model = needsVision ? provider.visionModel : provider.textModel;
    try {
      const response = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.apiKey}`,
          ...provider.extraHeaders,
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: opts.maxTokens ?? 1200,
          ...(provider.id === "gemini"
            ? { reasoning_effort: "low" }
            : { temperature: opts.temperature ?? 0.4 }),
        }),
        signal: AbortSignal.timeout(40_000),
      });
      if (!response.ok) {
        attempts.push({ provider: provider.id, error: `${response.status} ${(await response.text().catch(() => "")).slice(0, 200)}` });
        continue;
      }
      const json = await response.json();
      const text: string | undefined = json.choices?.[0]?.message?.content;
      if (!text?.trim()) {
        attempts.push({ provider: provider.id, error: "empty answer" });
        continue;
      }
      return { text, provider: provider.id, model };
    } catch (err) {
      attempts.push({ provider: provider.id, error: err instanceof Error ? err.message : String(err) });
    }
  }
  throw new AllProvidersFailedError(attempts);
}
