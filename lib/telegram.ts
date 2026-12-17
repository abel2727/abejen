import axios from "axios";

/**
 * Small helper around the Telegram Bot API for @abejen_bot.
 * The bot token is read from TELEGRAM_BOT_TOKEN (never hard-code it).
 */

export const BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || "abejen_bot";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_BASE_URL || "https://abejen.et").replace(/\/+$/, "");
}

function apiUrl(method: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  return `https://api.telegram.org/bot${token}/${method}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function tg<T = any>(method: string, payload: Record<string, unknown> = {}): Promise<T> {
  const { data } = await axios.post(apiUrl(method), payload, { timeout: 20_000 });
  return data.result as T;
}

// ---------------------------------------------------------------------------
// Payment receipt notifications with ✅ Approve / ❌ Decline buttons
// ---------------------------------------------------------------------------

/**
 * Telegram user ids allowed to press Approve/Decline: comma-separated TELEGRAM_ADMINS_ID,
 * plus TELEGRAM_EXTRA_ADMINS_ID for approvers added later without editing the original list.
 */
export function telegramAdminIds(): string[] {
  const ids = [process.env.TELEGRAM_ADMINS_ID, process.env.TELEGRAM_EXTRA_ADMINS_ID]
    .join(",")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

export function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Marks where the status line starts, so it can be replaced when an admin decides. */
export const PAYMENT_STATUS_MARKER = "\n\n📌 Status: ";

export type PaymentDecision = "pending" | "approved" | "declined";

type InlineButton = { text: string; callback_data?: string; url?: string };

export function paymentKeyboard(purchaseId: string, imageUrl: string | undefined, state: PaymentDecision) {
  const rows: InlineButton[][] = [];
  if (imageUrl && /^https?:\/\//.test(imageUrl)) rows.push([{ text: "🖼️ View receipt", url: imageUrl }]);
  if (state === "pending") {
    rows.push([
      { text: "✅ Approve", callback_data: `${purchaseId}:approve` },
      { text: "❌ Decline", callback_data: `${purchaseId}:decline` },
    ]);
  } else if (state === "approved") {
    rows.push([{ text: "↩️ Change to Declined", callback_data: `${purchaseId}:decline` }]);
  } else {
    rows.push([{ text: "↩️ Change to Approved", callback_data: `${purchaseId}:approve` }]);
  }
  return { inline_keyboard: rows };
}

export type PaymentNotification = {
  purchaseId: string;
  imageUrl: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  courseTitle?: string | null;
  price?: number | string | null;
  /** e.g. "abc10 (owner: Abel S.) — was 500 ETB, now 450 ETB" */
  promo?: string | null;
  source: "website" | "telegram";
};

/**
 * Sends the receipt to TELEGRAM_NOTIFICATION_CHANNEL_ID, or — if no channel is set —
 * privately to every admin in TELEGRAM_ADMINS_ID (each admin must have pressed Start in the bot once).
 * Never throws: a failed notification must not fail the student's purchase.
 */
export async function sendPaymentNotification(n: PaymentNotification): Promise<{ sent: number; failed: number }> {
  const channel = process.env.TELEGRAM_NOTIFICATION_CHANNEL_ID?.trim();
  const targets = channel ? [channel] : telegramAdminIds();
  if (!process.env.TELEGRAM_BOT_TOKEN || targets.length === 0) {
    console.warn("[TELEGRAM_PAYMENT]: no TELEGRAM_NOTIFICATION_CHANNEL_ID or TELEGRAM_ADMINS_ID set — notification skipped");
    return { sent: 0, failed: 0 };
  }

  const name = `${n.firstName ?? ""} ${n.lastName ?? ""}`.trim() || "N/A";
  const lines = [
    `🛒 <b>Receipt submitted</b> (${n.source === "telegram" ? "Telegram bot" : "website"})`,
    "",
    `👤 <b>Name:</b> ${escapeHtml(name)}`,
    `📧 <b>Email:</b> ${escapeHtml(n.email || "N/A")}`,
    ...(n.phone ? [`📞 <b>Phone:</b> ${escapeHtml(n.phone)}`] : []),
    "",
    `📚 <b>Course:</b> ${escapeHtml(n.courseTitle || "N/A")}`,
    `💵 <b>Price:</b> ${escapeHtml(String(n.price ?? "N/A"))} ETB`,
    ...(n.promo ? [`🏷️ <b>Promo:</b> ${escapeHtml(n.promo)}`] : []),
    "",
    `🆔 <b>Payment ID:</b> <code>${escapeHtml(n.purchaseId)}</code>`,
  ];
  const text = lines.join("\n") + PAYMENT_STATUS_MARKER + "⏳ Waiting for review";

  let sent = 0;
  let failed = 0;
  for (const chatId of targets) {
    try {
      try {
        await tg("sendPhoto", {
          chat_id: chatId,
          photo: n.imageUrl,
          caption: text,
          parse_mode: "HTML",
          reply_markup: paymentKeyboard(n.purchaseId, n.imageUrl, "pending"),
        });
      } catch {
        // Photo could not be fetched by Telegram (or caption too long) — fall back to text + link.
        await tg("sendMessage", {
          chat_id: chatId,
          text,
          parse_mode: "HTML",
          reply_markup: paymentKeyboard(n.purchaseId, n.imageUrl, "pending"),
        });
      }
      sent++;
    } catch (error) {
      failed++;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const reason = (error as any)?.response?.data?.description ?? String(error);
      console.error(`[TELEGRAM_PAYMENT]: could not notify ${chatId} about ${n.purchaseId}: ${reason}`);
    }
  }
  return { sent, failed };
}

/** Telegram messages are limited to 4096 characters — split long answers. */
export async function sendLongMessage(chatId: number, text: string, replyTo?: number) {
  const chunks: string[] = [];
  let rest = text.trim();
  while (rest.length > 0) {
    if (rest.length <= 4000) {
      chunks.push(rest);
      break;
    }
    let cut = rest.lastIndexOf("\n", 4000);
    if (cut < 2000) cut = 4000;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut).trim();
  }
  for (const [i, chunk] of chunks.entries()) {
    await tg("sendMessage", {
      chat_id: chatId,
      text: chunk,
      ...(i === 0 && replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {}),
    });
  }
}

/** Downloads a photo sent to the bot and returns it as a data URL for the AI. */
export async function downloadPhotoAsDataUrl(fileId: string): Promise<string> {
  const file = await tg<{ file_path: string; file_size?: number }>("getFile", { file_id: fileId });
  if (file.file_size && file.file_size > 5 * 1024 * 1024) throw new Error("Photo too large");
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const res = await axios.get<ArrayBuffer>(`https://api.telegram.org/file/bot${token}/${file.file_path}`, {
    responseType: "arraybuffer",
    timeout: 20_000,
  });
  const ext = file.file_path.split(".").pop()?.toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${Buffer.from(res.data).toString("base64")}`;
}

export const BOT_COMMANDS = [
  { command: "start", description: "Welcome & register for a course" },
  { command: "courses", description: "See Grade 8 courses" },
  { command: "live", description: "Upcoming live classes" },
  { command: "ask", description: "Ask Abejen AI a homework question" },
  { command: "help", description: "How to use Abejen bot" },
];

export const BOT_DESCRIPTION =
  "Abejen is the learning home for Grade 8 students in Ethiopia 🇪🇹\n\n📚 Video lessons & practice exams\n🤖 Send a question or a photo of your homework — Abejen AI explains it step by step\n📡 Live classes with teachers\n\nPress Start to begin!";

export const BOT_SHORT_DESCRIPTION =
  "Grade 8 lessons, practice exams, AI homework help and live classes.";
