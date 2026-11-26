import { NextResponse } from "next/server";
import { isAdmin } from "@/utils/roles";
import { BOT_COMMANDS, BOT_DESCRIPTION, BOT_SHORT_DESCRIPTION, BOT_USERNAME, siteUrl, tg } from "@/lib/telegram";

export const runtime = "nodejs";

/**
 * Connects @abejen_bot to this website.
 * Open  https://<your-site>/api/telegram-webhook/setup  while signed in as an admin.
 *
 * It registers the webhook (with the secret token), the command menu and the
 * bot description. Run it again whenever the domain or secret changes.
 */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Sign in as an admin first." }, { status: 401 });
  }
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return NextResponse.json({ error: "TELEGRAM_BOT_TOKEN is not set." }, { status: 500 });
  }
  if (!process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Set TELEGRAM_WEBHOOK_SECRET (any long random string, letters/numbers/_/-) first." },
      { status: 500 }
    );
  }

  const webhookUrl = `${siteUrl()}/api/telegram-webhook`;
  if (!webhookUrl.startsWith("https://")) {
    return NextResponse.json(
      { error: `Telegram needs an https URL. NEXT_PUBLIC_BASE_URL gives: ${webhookUrl}` },
      { status: 400 }
    );
  }

  try {
    const me = await tg<{ username: string }>("getMe");
    await tg("setWebhook", {
      url: webhookUrl,
      secret_token: process.env.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: true,
    });
    await tg("setMyCommands", { commands: BOT_COMMANDS });
    await tg("setMyDescription", { description: BOT_DESCRIPTION });
    await tg("setMyShortDescription", { short_description: BOT_SHORT_DESCRIPTION });
    const info = await tg("getWebhookInfo");

    return NextResponse.json({
      ok: true,
      bot: `@${me.username}`,
      expectedBot: `@${BOT_USERNAME}`,
      webhook: info,
    });
  } catch (error) {
    const message =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (error as any)?.response?.data?.description ?? (error instanceof Error ? error.message : String(error));
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
