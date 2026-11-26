
export const UPLOAD_SIZE_LIMIT = 5 * 1024 * 1024;

export const APP_NAME = "Abejen";
export const APP_TAGLINE = "Learn smarter for Grade 8.";
export const APP_DESCRIPTION =
  "Abejen helps Grade 8 students master every subject with short video lessons, practice exams, an AI study buddy and live classes with real teachers.";

export const placeholderCourseImage = "/images/getting-started-1.jpg";

// Contact & social links — override with NEXT_PUBLIC_* env vars in production.
export const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@abejen.et";
export const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "+251939339908";
export const telegramLink = process.env.NEXT_PUBLIC_TELEGRAM_LINK ?? "https://t.me/abejen";
export const tiktokLink1 = process.env.NEXT_PUBLIC_TIKTOK_LINK ?? "https://tiktok.com/@abejen";
export const tiktokLink2 = process.env.NEXT_PUBLIC_TIKTOK_LINK_2 ?? "https://tiktok.com/@abejen";
export const instagramLink = process.env.NEXT_PUBLIC_INSTAGRAM_LINK ?? "https://instagram.com/abejen";
export const youtubelink = process.env.NEXT_PUBLIC_YOUTUBE_LINK ?? "https://www.youtube.com/@Abejen";
export const telegramSupportUsername = process.env.NEXT_PUBLIC_TELEGRAM_SUPPORT_USERNAME ?? "abelavvd";
export const telegramBotLink = "https://t.me/abejen_bot";
export const MAX_ALLOWED_DEVICES = 2;

// Grade 8 subjects (Ethiopian curriculum) shown across the student UI.
export const GRADE8_SUBJECTS = [
  { key: "math", name: "Mathematics", emoji: "➗", color: "from-violet-500 to-indigo-500", blurb: "Algebra, geometry, ratios & data" },
  { key: "science", name: "General Science", emoji: "🔬", color: "from-emerald-500 to-teal-500", blurb: "Matter, energy, living things & Earth" },
  { key: "english", name: "English", emoji: "📖", color: "from-sky-500 to-blue-500", blurb: "Reading, grammar, writing & speaking" },
  { key: "amharic", name: "Amharic", emoji: "✍️", color: "from-amber-500 to-orange-500", blurb: "ሰዋሰው፣ ንባብ እና ጽሑፍ" },
  { key: "social", name: "Social Studies", emoji: "🌍", color: "from-rose-500 to-pink-500", blurb: "Geography, history & society" },
  { key: "citizenship", name: "Citizenship", emoji: "🤝", color: "from-fuchsia-500 to-purple-500", blurb: "Rights, duties & good values" },
  { key: "ict", name: "ICT", emoji: "💻", color: "from-cyan-500 to-sky-500", blurb: "Computers, internet & safety" },
  { key: "cte", name: "Career & Technical", emoji: "🛠️", color: "from-lime-500 to-green-500", blurb: "Skills for work & life" },
] as const;
