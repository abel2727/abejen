import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getViewer, newChannelName } from "@/lib/live";

const createSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(1000).optional(),
  subject: z.string().max(60).optional(),
  scheduledAt: z.coerce.date(),
  durationMinutes: z.coerce.number().int().min(10).max(300).default(60),
  courseId: z.string().optional().nullable(),
});

// List classes (students see everything that isn't ended long ago)
export async function GET() {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });

  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 14);
  const classes = await db.liveClass.findMany({
    where: { OR: [{ status: { not: "ENDED" } }, { endedAt: { gte: since } }] },
    orderBy: { scheduledAt: "asc" },
    include: { course: { select: { id: true, title: true } } },
  });
  return NextResponse.json(classes);
}

// Teacher creates / schedules a class
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });
  if (!viewer.isTeacher) return new NextResponse("Forbidden", { status: 403 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the class details." }, { status: 400 });
  }

  const data = parsed.data;
  const liveClass = await db.liveClass.create({
    data: {
      title: data.title,
      description: data.description || null,
      subject: data.subject || null,
      scheduledAt: data.scheduledAt,
      durationMinutes: data.durationMinutes,
      courseId: data.courseId || null,
      channelName: newChannelName(),
      hostUserId: viewer.userId,
      hostName: viewer.name,
    },
  });

  return NextResponse.json(liveClass, { status: 201 });
}
