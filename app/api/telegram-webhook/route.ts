import { approvePayment, cancelPayment } from "@/app/(dashboard)/dashboard/teacher/payment/actions";
import { supportPhone, telegramLink, telegramSupportUsername } from "@/app/constants";
import { AllProvidersFailedError, ChatMessage, completeChatWithFallback, hasAnyProvider } from "@/lib/ai/providers";
import { consumeAiQuota, TUTOR_SYSTEM_PROMPT } from "@/lib/ai/tutor";
import { db } from "@/lib/db";
import {
    downloadPhotoAsDataUrl,
    PAYMENT_STATUS_MARKER,
    PaymentDecision,
    paymentKeyboard,
    sendLongMessage,
    siteUrl,
    telegramAdminIds,
    tg,
} from "@/lib/telegram";
import * as Sentry from "@sentry/nextjs";
import { after, NextRequest } from "next/server";

const { logger } = Sentry;

export const runtime = "nodejs";
export const maxDuration = 60;

type TgUser = {
    id: number;
    is_bot: boolean;
    first_name: string;
    username?: string;
    language_code?: string;
};

type TgChat = {
    id: number;
    first_name?: string;
    username?: string;
    type: string;
};

type TgEntity = { type: string; offset: number; length: number; [key: string]: unknown };

interface TelegramWebhookBody {
    update_id: number;

    message?: {
        message_id: number;
        from: TgUser;
        chat: TgChat;
        date: number;
        text?: string;
        caption?: string;
        photo?: { file_id: string; width: number; height: number; file_size?: number }[];
    };

    callback_query?: {
        id: string;
        from: TgUser;
        message: {
            message_id: number;
            from: TgUser;
            chat: TgChat;
            photo?: { file_id: string }[];
            reply_markup?: {
                inline_keyboard: {
                    text: string;
                    callback_data?: string;
                    url?: string;
                }[][];
            };
            date: number;
            text?: string;
            entities?: TgEntity[];
            caption?: string;
            caption_entities?: TgEntity[];
        };
        chat_instance: string;
        data?: string;
    }
}

const ADMINS = telegramAdminIds();

const TELEGRAM_STYLE = `

You are replying inside a Telegram chat:
- Use plain text only. No Markdown symbols (no **, #, tables) and no LaTeX.
- Write maths plainly, e.g. 3x + 5 = 20, x², √16, 3/4, and put each step on its own line.
- Keep the answer under about 1,500 characters.`;

function registrationUrl(courseId: string, firstName: string, promoCode?: string) {
    const params = new URLSearchParams({ courseId, firstName });
    if (promoCode) params.set("promoCode", promoCode);
    return `${siteUrl()}/telegram-bot/registration?${params.toString()}`;
}

function formatEat(date: Date) {
    return date.toLocaleString("en-GB", {
        weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
        timeZone: "Africa/Addis_Ababa",
    });
}

export async function POST(req: NextRequest) {
    // Only Telegram knows this secret (set via /api/telegram-webhook/setup).
    // Without it anyone could POST fake updates, e.g. to approve payments.
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (secret && req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
        logger.warn(`[TELEGRAM_WEBHOOK_POST]: Rejected request with a wrong secret token`);
        return new Response("Unauthorized", { status: 401 });
    }

    try {
        const body = (await req.json()) as TelegramWebhookBody;

        if (!body || typeof body !== 'object') {
            logger.warn(`[TELEGRAM_WEBHOOK_POST]: Bad Request: Invalid JSON body`);
            return new Response("Bad Request", { status: 400 });
        }

        if (body.callback_query) {
            await handlePaymentCallback(body.callback_query);
            return new Response("OK", { status: 200 });
        }

        const message = body.message;
        if (!message || message.from?.is_bot) return new Response("OK", { status: 200 });

        const text = (message.text ?? "").trim();
        const command = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : null;

        if (command === "/start") {
            await handleStart(message);
        } else if (command === "/help") {
            await handleHelp(message.chat.id);
        } else if (command === "/courses") {
            await handleCourses(message.chat.id, message.from.first_name ?? "");
        } else if (command === "/live") {
            await handleLive(message.chat.id);
        } else if (command === "/ask" || (!command && message.chat.type === "private" && (text || message.photo))) {
            // AI answers can take a while: reply 200 to Telegram right away and
            // answer in the background so Telegram doesn't retry the update.
            after(() => handleAiQuestion(message, command === "/ask" ? text.replace(/^\/ask(@\w+)?/i, "").trim() : (text || message.caption || "")));
        }

        return new Response("OK", { status: 200 });
    } catch (error) {
        logger.error(`[TELEGRAM_WEBHOOK_POST]: Error: ${error}`);
        return new Response("Internal Server Error", { status: 500 });
    }
}

// ---------------------------------------------------------------------------
// Payment approval buttons (admins only)
// ---------------------------------------------------------------------------
async function handlePaymentCallback(cq: NonNullable<TelegramWebhookBody["callback_query"]>) {
    const answer = (text: string, show_alert = false) =>
        tg("answerCallbackQuery", { callback_query_id: cq.id, text, show_alert }).catch(() => {});

    const userId = cq.from.id.toString();
    if (!telegramAdminIds().includes(userId)) {
        logger.warn(`[TELEGRAM_WEBHOOK_POST]: Unauthorized: User ${userId} is not authorized to perform callback actions`);
        await answer("❌ Only Abejen admins can approve or decline payments.", true);
        return;
    }

    const [purchaseId, action] = (cq.data ?? "").split(":");
    if (!purchaseId || (action !== "approve" && action !== "decline")) {
        logger.warn(`[TELEGRAM_WEBHOOK_POST]: Bad Request: Unknown action ${action} for purchase ${purchaseId}`);
        await answer("❌ Unknown action.", true);
        return;
    }

    const purchase = await db.purchase.findUnique({ where: { id: purchaseId } });
    if (!purchase) {
        await answer("⚠️ This payment no longer exists — the student probably sent a newer receipt. Check the latest message.", true);
        await updatePaymentMessage(cq, "⚠️ Replaced by a newer receipt", undefined).catch(() => {});
        return;
    }

    const decision = action === "approve" ? "approved" : "declined";
    const result = action === "approve" ? await approvePayment(purchaseId) : await cancelPayment(purchaseId);
    if (result.status !== 200) {
        logger.error(`[TELEGRAM_WEBHOOK_POST]: Could not ${action} purchase ${purchaseId}: ${JSON.stringify(result.message)}`);
        await answer("⚠️ Could not save that. Please try again in a moment.", true);
        return;
    }
    logger.info(`[TELEGRAM_WEBHOOK_POST]: Purchase ${purchaseId} ${decision} by Telegram admin ${userId}`);

    await answer(decision === "approved" ? "✅ Approved — the student now has access to the course." : "❌ Declined — the student does not have access.");

    const who = cq.from.username ? `@${cq.from.username}` : cq.from.first_name;
    const status = `${decision === "approved" ? "✅ Approved" : "❌ Declined"} by ${who} · ${formatEat(new Date())}`;
    await updatePaymentMessage(cq, status, { purchaseId, imageUrl: purchase.imageUrl, decision }).catch((error) =>
        logger.warn(`[TELEGRAM_WEBHOOK_POST]: Could not update notification message: ${error}`)
    );
}

/** Rewrites the status line at the bottom of the receipt notification and swaps the buttons. */
async function updatePaymentMessage(
    cq: NonNullable<TelegramWebhookBody["callback_query"]>,
    status: string,
    next: { purchaseId: string; imageUrl: string; decision: PaymentDecision } | undefined
) {
    const msg = cq.message;
    if (!msg) return;

    const isPhoto = Boolean(msg.photo) || msg.caption !== undefined;
    const original = (isPhoto ? msg.caption : msg.text) ?? "";
    const entities = (isPhoto ? msg.caption_entities : msg.entities) ?? [];

    // Keep everything above the old status line (with its bold/code formatting), then add the new status.
    const cut = original.indexOf(PAYMENT_STATUS_MARKER);
    const base = cut >= 0 ? original.slice(0, cut) : original;
    const keptEntities = entities.filter((e) => e.offset + e.length <= base.length);
    const body = base + PAYMENT_STATUS_MARKER + status;
    const reply_markup = next ? paymentKeyboard(next.purchaseId, next.imageUrl, next.decision) : { inline_keyboard: [] };

    await tg(isPhoto ? "editMessageCaption" : "editMessageText", {
        chat_id: msg.chat.id,
        message_id: msg.message_id,
        ...(isPhoto ? { caption: body, caption_entities: keptEntities } : { text: body, entities: keptEntities }),
        reply_markup,
    });
}

// ---------------------------------------------------------------------------
// /start — welcome + course registration buttons (supports promo deep links)
// ---------------------------------------------------------------------------
async function handleStart(message: NonNullable<TelegramWebhookBody["message"]>) {
    const firstName = message.from?.first_name ?? '';
    const greeting = `Hey ${(message.from?.first_name ?? message.from?.username ?? '').trim()}!


👋 Welcome to Abejen.

Abejen is the online learning home for Grade 8 students in Ethiopia — video lessons, practice exams, an AI study buddy and live classes to help you ace your Grade 8 exam.

🤖 Stuck on homework? Just send me your question or a photo of it here and I'll explain it step by step.

Tap a button below to register for a course!`;

    const payload = message.text?.split(' ')[1]?.trim();
    const promo = payload
        ? await db.promoCode.findUnique({
            where: { code: payload.toLowerCase() },
            include: { course: true },
        })
        : null;

    if (promo && promo.isActive && promo.courseId && promo.course?.isPublished) {
        await tg("sendMessage", {
            chat_id: message.chat.id,
            text: greeting,
            reply_markup: {
                inline_keyboard: [[{
                    text: `Register for ${promo.course.title}`,
                    web_app: { url: registrationUrl(promo.courseId, firstName, promo.code) },
                }]],
            },
        });
        return;
    }

    const courses = await db.course.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
    });

    const usePromo = promo && promo.isActive && !promo.courseId ? promo.code : undefined;
    await tg("sendMessage", {
        chat_id: message.chat.id,
        text: payload && !usePromo ? `⚠️ That promo link is no longer valid, but here are our current courses:\n\n${greeting}` : greeting,
        reply_markup: {
            inline_keyboard: courses.map(course => ([{
                text: `Register for ${course.title}`,
                web_app: { url: registrationUrl(course.id, firstName, usePromo) },
            }])),
        },
    });
}

async function handleHelp(chatId: number) {
    await tg("sendMessage", {
        chat_id: chatId,
        text: `Here's what I can do:

/start – register for a Grade 8 course
/courses – see all courses
/live – upcoming live classes
/ask – ask Abejen AI a question (or just send me a message or a photo of your homework)

Need help from a person? Reach us here:

Channel: ${telegramLink}
Telegram: @${telegramSupportUsername}
Phone Number: ${supportPhone}
`,
    });
}

async function handleCourses(chatId: number, firstName: string) {
    const courses = await db.course.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
    });
    if (courses.length === 0) {
        await tg("sendMessage", { chat_id: chatId, text: "New Grade 8 courses are coming soon. Check back later! 📚" });
        return;
    }
    await tg("sendMessage", {
        chat_id: chatId,
        text: "📚 Grade 8 courses on Abejen — tap one to register:",
        reply_markup: {
            inline_keyboard: courses.map(course => ([{
                text: course.price ? `${course.title} · ${course.price} birr` : course.title,
                web_app: { url: registrationUrl(course.id, firstName) },
            }])),
        },
    });
}

async function handleLive(chatId: number) {
    const classes = await db.liveClass.findMany({
        where: { status: { in: ["LIVE", "SCHEDULED"] } },
        orderBy: [{ status: "asc" }, { scheduledAt: "asc" }],
        take: 8,
    });
    if (classes.length === 0) {
        await tg("sendMessage", { chat_id: chatId, text: "No live classes are scheduled right now. We'll post new ones soon! 📡" });
        return;
    }
    const lines = classes.map(c =>
        `${c.status === "LIVE" ? "🔴 LIVE NOW" : `🗓 ${formatEat(c.scheduledAt)}`}\n${c.subject ? `${c.subject} – ` : ""}${c.title}`
    );
    await tg("sendMessage", {
        chat_id: chatId,
        text: `📡 Abejen live classes (Ethiopia time)\n\n${lines.join("\n\n")}\n\nJoin from the website after signing in:`,
        reply_markup: {
            inline_keyboard: [[{ text: "Open live classes", url: `${siteUrl()}/dashboard/live` }]],
        },
    });
}

// ---------------------------------------------------------------------------
// AI homework help (text or photo)
// ---------------------------------------------------------------------------
async function handleAiQuestion(message: NonNullable<TelegramWebhookBody["message"]>, question: string) {
    const chatId = message.chat.id;
    try {
        if (!question && !message.photo?.length) {
            await tg("sendMessage", {
                chat_id: chatId,
                text: "Send me your question, or a photo of the question from your book, and I'll help you solve it 🙂",
            });
            return;
        }

        if (!hasAnyProvider()) {
            await tg("sendMessage", { chat_id: chatId, text: "Abejen AI isn't switched on yet. Please try again later." });
            return;
        }

        const isAdmin = ADMINS.includes(String(message.from.id));
        const quota = await consumeAiQuota(`tg:${message.from.id}`, isAdmin);
        if (!quota.allowed) {
            await tg("sendMessage", {
                chat_id: chatId,
                text: "You've reached today's question limit. Come back tomorrow — great work studying today! 🌟",
            });
            return;
        }

        await tg("sendChatAction", { chat_id: chatId, action: "typing" }).catch(() => {});

        const userContent: ChatMessage["content"] = message.photo?.length
            ? [
                { type: "text", text: question || "Please help me with the question in this picture." },
                {
                    type: "image_url",
                    // Telegram sends several sizes; the last one is the largest.
                    image_url: { url: await downloadPhotoAsDataUrl(message.photo[message.photo.length - 1].file_id) },
                },
            ]
            : question;

        const system =
            TUTOR_SYSTEM_PROMPT +
            TELEGRAM_STYLE +
            (message.from.first_name ? `\nThe student's first name is ${message.from.first_name}.` : "");

        const { text } = await completeChatWithFallback([
            { role: "system", content: system },
            { role: "user", content: userContent },
        ]);

        await sendLongMessage(chatId, text, message.message_id);
    } catch (error) {
        logger.error(`[TELEGRAM_AI]: ${error instanceof AllProvidersFailedError ? error.message : error}`);
        await tg("sendMessage", {
            chat_id: chatId,
            text: "Sorry, Abejen AI is busy right now. Please try again in a minute 🙏",
        }).catch(() => {});
    }
}
