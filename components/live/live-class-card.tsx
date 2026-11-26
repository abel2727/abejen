import Link from "next/link";
import { CalendarClock, Clock, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { GRADE8_SUBJECTS } from "@/app/constants";

export type LiveClassCardData = {
  id: string;
  title: string;
  subject: string | null;
  hostName: string | null;
  scheduledAt: Date;
  durationMinutes: number;
  status: "SCHEDULED" | "LIVE" | "ENDED";
  course?: { title: string } | null;
};

export function formatClassTime(date: Date) {
  return date.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Addis_Ababa",
  });
}

export default function LiveClassCard({
  liveClass,
  href,
  actions,
}: {
  liveClass: LiveClassCardData;
  href?: string;
  actions?: React.ReactNode;
}) {
  const subject = GRADE8_SUBJECTS.find((s) => s.name === liveClass.subject);
  const live = liveClass.status === "LIVE";

  const body = (
    <div
      className={cn(
        "group relative flex h-full flex-col rounded-3xl p-5 ring-1 transition-all",
        live ? "bg-ink text-white ring-ink" : "bg-white ring-black/5 hover:-translate-y-0.5 hover:shadow-md",
        liveClass.status === "ENDED" && "opacity-70"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-xl",
            subject?.color ?? "from-primary-500 to-primary-700"
          )}
        >
          <span aria-hidden>{subject?.emoji ?? "🎓"}</span>
        </div>
        {live ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-2.5 py-1 text-xs font-bold text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> LIVE NOW
          </span>
        ) : liveClass.status === "ENDED" ? (
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-ink/60">Ended</span>
        ) : (
          <span className="rounded-full bg-primary-100 px-2.5 py-1 text-xs font-bold text-primary-700">Upcoming</span>
        )}
      </div>

      <p className={cn("mt-4 text-xs font-bold uppercase tracking-wide", live ? "text-sun" : "text-primary-500")}>
        {liveClass.subject ?? "Live class"}
      </p>
      <h3 className="mt-1 font-display text-lg font-semibold leading-snug">{liveClass.title}</h3>
      {liveClass.hostName && (
        <p className={cn("text-sm", live ? "text-white/70" : "text-ink/60")}>with {liveClass.hostName}</p>
      )}

      <div className={cn("mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm", live ? "text-white/70" : "text-ink/60")}>
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="h-4 w-4" /> {formatClassTime(liveClass.scheduledAt)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-4 w-4" /> {liveClass.durationMinutes} min
        </span>
        {liveClass.course && (
          <span className="inline-flex items-center gap-1">
            <Lock className="h-4 w-4" /> {liveClass.course.title}
          </span>
        )}
      </div>
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
