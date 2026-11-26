import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getViewer } from "@/lib/live";

const patchSchema = z.object({
  action: z.enum(["start", "end"]).optional(),
  title: z.string().min(3).max(120).optional(),
  description: z.string().max(1000).optional().nullable(),
  subject: z.string().max(60).optional().nullable(),
  scheduledAt: z.coerce.date().optional(),
  durationMinutes: z.coerce.number().int().min(10).max(300).optional(),
  courseId: z.string().optional().nullable(),
});

type Params = { params: Promise<{ liveId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });
  const { liveId } = await params;
  const liveClass = await db.liveClass.findUnique({ where: { id: liveId } });
  if (!liveClass) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json({
    id: liveClass.id,
    status: liveClass.status,
    startedAt: liveClass.startedAt,
    endedAt: liveClass.endedAt,
  });
}

export async function PATCH(req: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });
  if (!viewer.isTeacher) return new NextResponse("Forbidden", { status: 403 });

  const { liveId } = await params;
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { action, ...fields } = parsed.data;
  const existing = await db.liveClass.findUnique({ where: { id: liveId } });
  if (!existing) return new NextResponse("Not found", { status: 404 });

  const statusUpdate =
    action === "start"
      ? { status: "LIVE" as const, startedAt: existing.startedAt ?? new Date(), endedAt: null }
      : action === "end"
        ? { status: "ENDED" as const, endedAt: new Date() }
        : {};

  const updated = await db.liveClass.update({
    where: { id: liveId },
    data: { ...fields, ...statusUpdate },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });
  if (!viewer.isTeacher) return new NextResponse("Forbidden", { status: 403 });
  const { liveId } = await params;
  await db.liveClass.delete({ where: { id: liveId } });
  return new NextResponse(null, { status: 204 });
}
