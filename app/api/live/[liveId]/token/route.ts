import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  agoraConfigured,
  buildRtcToken,
  canAccessLiveClass,
  getViewer,
  HOST_CAMERA_UID,
  HOST_SCREEN_UID,
  studentUidFor,
} from "@/lib/live";

type Params = { params: Promise<{ liveId: string }> };

export async function POST(_req: Request, { params }: Params) {
  const viewer = await getViewer();
  if (!viewer) return new NextResponse("Unauthorized", { status: 401 });

  if (!agoraConfigured()) {
    return NextResponse.json({ error: "Live video is not set up yet (missing Agora App ID)." }, { status: 503 });
  }

  const { liveId } = await params;
  const liveClass = await db.liveClass.findUnique({ where: { id: liveId } });
  if (!liveClass) return NextResponse.json({ error: "Class not found" }, { status: 404 });

  if (liveClass.status === "ENDED") {
    return NextResponse.json({ error: "This class has ended." }, { status: 410 });
  }
  if (!(await canAccessLiveClass(liveClass, viewer))) {
    return NextResponse.json({ error: "Enroll in this course to join the live class." }, { status: 403 });
  }

  const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID!;
  const channel = liveClass.channelName;

  if (viewer.isTeacher) {
    return NextResponse.json({
      appId,
      channel,
      role: "host",
      uid: HOST_CAMERA_UID,
      token: buildRtcToken(channel, HOST_CAMERA_UID, true),
      screenUid: HOST_SCREEN_UID,
      screenToken: buildRtcToken(channel, HOST_SCREEN_UID, true),
    });
  }

  if (liveClass.status !== "LIVE") {
    return NextResponse.json({ error: "The teacher hasn't started the class yet." }, { status: 425 });
  }

  const uid = studentUidFor(viewer.userId);
  return NextResponse.json({
    appId,
    channel,
    role: "audience",
    uid,
    token: buildRtcToken(channel, uid, false),
  });
}
