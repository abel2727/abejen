import { auth, currentUser } from "@clerk/nextjs/server";
import agoraToken from "agora-token";
import { db } from "@/lib/db";

/** Reserved Agora uids for the teacher's streams; students get uids >= 1000. */
export const HOST_CAMERA_UID = 1;
export const HOST_SCREEN_UID = 2;

// agora-token is CommonJS: use the default import for ESM/bundler compatibility.
const { RtcRole, RtcTokenBuilder } = agoraToken;

const TOKEN_TTL_SECONDS = 60 * 60 * 3; // 3 hours

export function agoraConfigured() {
  return !!process.env.NEXT_PUBLIC_AGORA_APP_ID;
}

/** Stable numeric Agora uid derived from the Clerk user id. */
export function studentUidFor(userId: string) {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return 1000 + (hash % 2_000_000_000);
}

/**
 * Returns an RTC token, or null when the Agora project has no App Certificate
 * (App ID–only "testing mode" projects accept a null token).
 */
export function buildRtcToken(channelName: string, uid: number, publisher: boolean) {
  const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID!;
  const certificate = process.env.AGORA_APP_CERTIFICATE;
  if (!certificate) return null;
  return RtcTokenBuilder.buildTokenWithUid(
    appId,
    certificate,
    channelName,
    uid,
    publisher ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER,
    TOKEN_TTL_SECONDS,
    TOKEN_TTL_SECONDS
  );
}

export async function getViewer() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await currentUser();
  const isTeacher = user?.publicMetadata?.role === "admin";
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    "Student";
  return { userId, isTeacher, name };
}

/** Can this viewer watch the class? Course-linked classes need an approved purchase. */
export async function canAccessLiveClass(
  liveClass: { courseId: string | null },
  viewer: { userId: string; isTeacher: boolean }
) {
  if (viewer.isTeacher || !liveClass.courseId) return true;
  const purchase = await db.purchase.findUnique({
    where: { userId_courseId: { userId: viewer.userId, courseId: liveClass.courseId } },
  });
  return !!purchase?.approved;
}

export function newChannelName() {
  return `abejen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
