import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getViewer } from "@/lib/live";
import LiveClassCard from "@/components/live/live-class-card";

export const metadata: Metadata = { title: "Live classes" };
export const dynamic = "force-dynamic";

export default async function LiveClassesPage() {
  const viewer = await getViewer();
  if (!viewer) return redirect("/sign-in");

  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7);
  const classes = await db.liveClass.findMany({
    where: { OR: [{ status: { not: "ENDED" } }, { endedAt: { gte: since } }] },
    orderBy: { scheduledAt: "asc" },
    include: { course: { select: { title: true } } },
  });

  const live = classes.filter((c) => c.status === "LIVE");
  const upcoming = classes.filter((c) => c.status === "SCHEDULED");
  const past = classes.filter((c) => c.status === "ENDED").reverse();

  return (
    <div className="space-y-10 p-4 md:p-6">
      <div className="rounded-[2rem] bg-gradient-to-br from-primary-500 to-primary-700 p-6 text-white md:p-8">
        <h1 className="font-display text-3xl font-semibold md:text-4xl">Live classes 📡</h1>
        <p className="mt-2 max-w-xl text-white/85">
          Learn together with your teacher in real time. Join from your phone or computer and ask questions in the chat.
        </p>
      </div>

      {live.length > 0 && (
        <Section title="Happening now" emoji="🔴">
          {live.map((c) => (
            <LiveClassCard key={c.id} liveClass={c} href={`/dashboard/live/${c.id}`} />
          ))}
        </Section>
      )}

      <Section title="Coming up" emoji="🗓️">
        {upcoming.length === 0 ? (
          <Empty text="No classes scheduled yet. Check back soon!" />
        ) : (
          upcoming.map((c) => <LiveClassCard key={c.id} liveClass={c} href={`/dashboard/live/${c.id}`} />)
        )}
      </Section>

      {past.length > 0 && (
        <Section title="Recently finished" emoji="✅">
          {past.map((c) => (
            <LiveClassCard key={c.id} liveClass={c} />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({ title, emoji, children }: { title: string; emoji: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 font-display text-2xl font-semibold text-ink">
        <span aria-hidden>{emoji}</span> {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="col-span-full rounded-3xl border-2 border-dashed p-10 text-center text-ink/50">{text}</div>
  );
}
