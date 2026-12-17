# Abejen — setup for the new features

## 1. Database migration

New tables: `LiveClass`, `LiveClassMessage`, `AiUsage`.

```bash
npx prisma migrate deploy   # production
# or: npx prisma migrate dev
```

## 2. Environment variables

Add these to `.env` (local) and to your Vercel project settings.

```bash
# ---- AI tutor (set at least ONE key; all have free tiers) ----
GEMINI_API_KEY=        # https://aistudio.google.com/apikey  (text + photos)
GROQ_API_KEY=          # https://console.groq.com/keys       (text + photos)
OPENROUTER_API_KEY=    # https://openrouter.ai/keys          (free models)

# Optional
AI_PROVIDER_ORDER=gemini,groq,openrouter   # try order; falls back automatically
AI_DAILY_LIMIT=40                          # questions per student per day (teachers unlimited, 0 = no limit)
# GEMINI_MODEL=gemini-flash-latest
# GROQ_MODEL=llama-3.3-70b-versatile
# GROQ_VISION_MODEL=meta-llama/llama-4-scout-17b-16e-instruct
# OPENROUTER_MODEL=openrouter/free

# ---- Live classes (Agora) ----
NEXT_PUBLIC_AGORA_APP_ID=      # Agora Console → Project → App ID
AGORA_APP_CERTIFICATE=         # Agora Console → Project → Primary Certificate (leave empty only for "testing mode" projects)

# ---- Optional contact links ----
# NEXT_PUBLIC_SUPPORT_EMAIL=  NEXT_PUBLIC_TELEGRAM_LINK=  NEXT_PUBLIC_INSTAGRAM_LINK=  NEXT_PUBLIC_YOUTUBE_LINK=
```

## 3. How it works

### Ask AI — `/dashboard/ask-ai`
- Students type a question or upload/take a photo (photos are shrunk in the browser before upload).
- `app/api/ai/ask/route.ts` sends it to the first working free provider in `AI_PROVIDER_ORDER`
  (`lib/ai/providers.ts`). If one fails or hits its rate limit, the next one answers.
- Answers stream back live, with math formatting (KaTeX).
- The tutor prompt (`lib/ai/tutor.ts`) is written for Grade 8: step-by-step teaching, Amharic replies
  when the student writes in Amharic, age-appropriate safety rules.

### Live classes (Agora)
- Teachers (Clerk users with `publicMetadata.role = "admin"`): **Sidebar → Admin → Live Classes**
  (`/dashboard/teacher/live`). Schedule a class or press **Start now**, then **Go live**.
  Controls: mic, camera, screen share, end class.
- Students: **Sidebar → Live Classes** (`/dashboard/live`) to see live/upcoming classes and join.
  Students watch only (audience role) and talk to the teacher in the class chat.
- A class can be free for all signed-in students or limited to students with an approved purchase of a course.
- Tokens are created server-side in `app/api/live/[liveId]/token/route.ts`.

## 4. Telegram bot (@abejen_bot)

### Environment variables
```bash
TELEGRAM_BOT_TOKEN=            # from BotFather — keep it secret, never commit it
TELEGRAM_WEBHOOK_SECRET=       # any long random string (A-Z a-z 0-9 _ -), e.g. from: openssl rand -hex 32
TELEGRAM_ADMINS_ID=            # comma-separated Telegram user IDs allowed to approve/decline payments
TELEGRAM_EXTRA_ADMINS_ID=      # optional: more approver IDs, added on top of TELEGRAM_ADMINS_ID
TELEGRAM_NOTIFICATION_CHANNEL_ID=  # channel/group where payment receipts are posted
NEXT_PUBLIC_BASE_URL=https://abejen.et   # your real https domain (used for the webhook + registration links)
# TELEGRAM_BOT_USERNAME=abejen_bot
```

### Connect the bot (one time, and again if the domain changes)
1. Deploy with the variables above.
2. Sign in to the website as an admin and open **`https://<your-domain>/api/telegram-webhook/setup`**.
   It sets the webhook (with the secret), the command menu and the bot description, and shows the result.
3. Add **@abejen_bot** as an **admin** of the payment notification channel, so it can post receipts there.

### What the bot does
- `/start`: welcome message with course registration buttons. Promo deep links still work:
  `https://t.me/abejen_bot?start=PROMOCODE`
- `/courses`: list of published courses
- `/live`: live and upcoming live classes (Ethiopia time)
- `/ask` (or just send any message or photo in a private chat): Abejen AI answers step by step
  (same free AI providers and daily limit as the website)
- `/help`: contact details
- Payment receipts: Approve / Decline buttons for admins (unchanged)
