import { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { agoraConfigured, getViewer } from "@/lib/live";
import TeacherLiveManager from "./components/teacher-live-manager";

export const metadata: Metadata = { title: "Teach live" };
export const dynamic = "force-dynamic";

export default async function TeacherLivePage() {
  const viewer = await getViewer();
  if (!viewer?.isTeacher) return redirect("/dashboard");

  const [classes, courses] = await Promise.all([
    db.liveClass.findMany({
      orderBy: [{ status: "asc" }, { scheduledAt: "desc" }],
      take: 100,
      include: { course: { select: { title: true } }, _count: { select: { messages: true } } },
    }),
    db.course.findMany({ select: { id: true, title: true }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <TeacherLiveManager
      agoraReady={agoraConfigured()}
      courses={courses}
      classes={classes.map((c) => ({
        id: c.id,
        title: c.title,
        subject: c.subject,
        hostName: c.hostName,
        scheduledAt: c.scheduledAt.toISOString(),
        durationMinutes: c.durationMinutes,
        status: c.status,
        course: c.course,
        messageCount: c._count.messages,
      }))}
    />
  );
}
