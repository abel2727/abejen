import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { canAccessLiveClass, getViewer } from "@/lib/live";
import { Button } from "@/components/ui/button";
import LiveRoom from "./components/live-room";

export default async function LiveClassPage({ params }: { params: Promise<{ liveId: string }> }) {
  const viewer = await getViewer();
  if (!viewer) return redirect("/sign-in");

  const { liveId } = await params;
  const liveClass = await db.liveClass.findUnique({
    where: { id: liveId },
    include: { course: { select: { id: true, title: true } } },
  });
  if (!liveClass) return notFound();

  if (!(await canAccessLiveClass(liveClass, viewer))) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-10 text-center">
        <p className="text-5xl">🔒</p>
        <h1 className="font-display text-2xl font-semibold text-ink">This live class is for enrolled students</h1>
        <p className="text-ink/60">
          Join <b>{liveClass.course?.title}</b> to watch this class with your teacher.
        </p>
        {liveClass.course && (
          <Button asChild className="rounded-full bg-primary-500 font-bold hover:bg-primary-700">
            <Link href={`/courses/${liveClass.course.id}`}>View course</Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <LiveRoom
      isTeacher={viewer.isTeacher}
      liveClass={{
        id: liveClass.id,
        title: liveClass.title,
        subject: liveClass.subject,
        description: liveClass.description,
        hostName: liveClass.hostName,
        scheduledAt: liveClass.scheduledAt.toISOString(),
        status: liveClass.status,
      }}
    />
  );
}
