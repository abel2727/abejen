"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  ILocalVideoTrack,
  IMicrophoneAudioTrack,
  IRemoteVideoTrack,
} from "agora-rtc-sdk-ng";
import {
  ArrowLeft,
  Loader2,
  Maximize,
  Mic,
  MicOff,
  MonitorUp,
  MonitorX,
  PhoneOff,
  Radio,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import LiveChat from "./live-chat";

type Status = "SCHEDULED" | "LIVE" | "ENDED";

type TokenResponse = {
  appId: string;
  channel: string;
  role: "host" | "audience";
  uid: number;
  token: string | null;
  screenUid?: number;
  screenToken?: string | null;
};

type PlayableVideo = Pick<IRemoteVideoTrack, "play" | "stop"> | ILocalVideoTrack | ICameraVideoTrack;

const HOST_CAMERA_UID = 1;
const HOST_SCREEN_UID = 2;

export type LiveRoomProps = {
  liveClass: {
    id: string;
    title: string;
    subject: string | null;
    description: string | null;
    hostName: string | null;
    scheduledAt: string;
    status: Status;
  };
  isTeacher: boolean;
};

export default function LiveRoom({ liveClass, isTeacher }: LiveRoomProps) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(liveClass.status);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [videos, setVideos] = useState<{ camera?: PlayableVideo; screen?: PlayableVideo }>({});
  const [connection, setConnection] = useState<string>("DISCONNECTED");

  const stageRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const screenClientRef = useRef<IAgoraRTCClient | null>(null);
  const micRef = useRef<IMicrophoneAudioTrack | null>(null);
  const camRef = useRef<ICameraVideoTrack | null>(null);
  const screenTrackRef = useRef<ILocalVideoTrack | null>(null);
  const tokenRef = useRef<TokenResponse | null>(null);

  // Play whichever video tracks we have into the stage / picture-in-picture.
  useEffect(() => {
    const { camera, screen } = videos;
    camera?.stop();
    screen?.stop();
    if (screen && stageRef.current) {
      screen.play(stageRef.current, { fit: "contain" });
      if (camera && pipRef.current) camera.play(pipRef.current, { fit: "cover" });
    } else if (camera && stageRef.current) {
      camera.play(stageRef.current, { fit: "contain", mirror: isTeacher });
    }
  }, [videos, isTeacher]);

  const cleanup = useCallback(async () => {
    try {
      screenTrackRef.current?.close();
      micRef.current?.close();
      camRef.current?.close();
      screenTrackRef.current = null;
      micRef.current = null;
      camRef.current = null;
      await screenClientRef.current?.leave();
      await clientRef.current?.leave();
    } catch (e) {
      console.warn("leave error", e);
    }
    screenClientRef.current = null;
    clientRef.current = null;
    setVideos({});
    setJoined(false);
    setSharing(false);
  }, []);

  useEffect(() => () => void cleanup(), [cleanup]);

  async function fetchToken(): Promise<TokenResponse> {
    const res = await fetch(`/api/live/${liveClass.id}/token`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not join the class.");
    return data as TokenResponse;
  }

  async function join(): Promise<boolean> {
    setJoining(true);
    try {
      const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;
      AgoraRTC.setLogLevel(3); // warnings only
      AgoraRTC.onAutoplayFailed = () => setNeedsAudioUnlock(true);

      const t = await fetchToken();
      tokenRef.current = t;

      const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
      clientRef.current = client;
      client.on("connection-state-change", (cur) => setConnection(cur));

      if (t.role === "host") {
        await client.setClientRole("host");
        await client.join(t.appId, t.channel, t.token, t.uid);
        const [mic, cam] = await AgoraRTC.createMicrophoneAndCameraTracks(
          { AEC: true, ANS: true },
          { encoderConfig: "720p_2" }
        );
        micRef.current = mic;
        camRef.current = cam;
        await client.publish([mic, cam]);
        setVideos({ camera: cam });
        setMicOn(true);
        setCamOn(true);
      } else {
        await client.setClientRole("audience", { level: 1 });
        client.on("user-published", async (user: IAgoraRTCRemoteUser, mediaType) => {
          await client.subscribe(user, mediaType);
          if (mediaType === "audio") user.audioTrack?.play();
          if (mediaType === "video" && user.videoTrack) {
            const key = user.uid === HOST_SCREEN_UID ? "screen" : "camera";
            setVideos((v) => ({ ...v, [key]: user.videoTrack }));
          }
        });
        client.on("user-unpublished", (user: IAgoraRTCRemoteUser, mediaType) => {
          if (mediaType === "video") {
            const key = user.uid === HOST_SCREEN_UID ? "screen" : "camera";
            setVideos((v) => ({ ...v, [key]: undefined }));
          }
        });
        client.on("user-left", (user: IAgoraRTCRemoteUser) => {
          if (user.uid === HOST_CAMERA_UID) setVideos((v) => ({ ...v, camera: undefined }));
          if (user.uid === HOST_SCREEN_UID) setVideos((v) => ({ ...v, screen: undefined }));
        });
        await client.join(t.appId, t.channel, t.token, t.uid);
      }

      setJoined(true);
      return true;
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Could not join the class.";
      toast.error(
        msg.includes("PERMISSION_DENIED") || msg.includes("NotAllowedError")
          ? "Please allow camera and microphone access in your browser."
          : msg
      );
      await cleanup();
      return false;
    } finally {
      setJoining(false);
    }
  }

  async function setClassStatus(action: "start" | "end") {
    const res = await fetch(`/api/live/${liveClass.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) throw new Error("Could not update the class");
    const updated = await res.json();
    setStatus(updated.status);
  }

  async function goLive() {
    if (!joined && !(await join())) return;
    try {
      await setClassStatus("start");
      toast.success("You're live! Students can join now.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function endClass() {
    if (!confirm("End the class for everyone?")) return;
    try {
      await setClassStatus("end");
      await cleanup();
      toast.success("Class ended");
      router.push("/dashboard/teacher/live");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function toggleMic() {
    if (!micRef.current) return;
    await micRef.current.setEnabled(!micOn);
    setMicOn(!micOn);
  }

  async function toggleCam() {
    if (!camRef.current) return;
    await camRef.current.setEnabled(!camOn);
    setCamOn(!camOn);
  }

  async function stopShare() {
    screenTrackRef.current?.close();
    screenTrackRef.current = null;
    await screenClientRef.current?.leave().catch(() => {});
    screenClientRef.current = null;
    setSharing(false);
    setVideos((v) => ({ ...v, screen: undefined }));
  }

  async function startShare() {
    const t = tokenRef.current;
    if (!t || t.screenUid === undefined) return;
    try {
      const AgoraRTC = (await import("agora-rtc-sdk-ng")).default;
      const screenTrack = (await AgoraRTC.createScreenVideoTrack(
        { encoderConfig: "1080p_1", optimizationMode: "detail" },
        "disable"
      )) as ILocalVideoTrack;
      const screenClient = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
      await screenClient.setClientRole("host");
      await screenClient.join(t.appId, t.channel, t.screenToken ?? null, t.screenUid);
      await screenClient.publish(screenTrack);
      screenTrack.on("track-ended", () => void stopShare());
      screenTrackRef.current = screenTrack;
      screenClientRef.current = screenClient;
      setSharing(true);
      setVideos((v) => ({ ...v, screen: screenTrack }));
    } catch (err) {
      console.error(err);
      toast.error("Screen sharing was cancelled or isn't supported on this device.");
    }
  }

  function onStatusFromChat(next: Status) {
    setStatus((prev) => {
      if (prev !== "ENDED" && next === "ENDED" && !isTeacher) {
        void cleanup();
        toast("The teacher ended the class. Great job today! 👏");
      }
      return next;
    });
  }

  const hasVideo = !!(videos.camera || videos.screen);
  const scheduled = new Date(liveClass.scheduledAt);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6 xl:flex-row">
      <div className="min-w-0 flex-1 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={isTeacher ? "/dashboard/teacher/live" : "/dashboard/live"}
            className="rounded-full border p-2 hover:bg-muted"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="mr-auto min-w-0">
            <div className="flex items-center gap-2">
              {status === "LIVE" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-2.5 py-0.5 text-xs font-bold text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> LIVE
                </span>
              )}
              {liveClass.subject && (
                <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-bold text-primary-700">
                  {liveClass.subject}
                </span>
              )}
            </div>
            <h1 className="truncate font-display text-xl font-semibold text-ink md:text-2xl">{liveClass.title}</h1>
            {liveClass.hostName && <p className="text-sm text-ink/60">with {liveClass.hostName}</p>}
          </div>
        </div>

        {/* Video stage */}
        <div ref={containerRef} className="relative aspect-video w-full overflow-hidden rounded-3xl bg-ink">
          <div ref={stageRef} className="absolute inset-0" />
          <div
            ref={pipRef}
            className={cn(
              "absolute bottom-3 right-3 aspect-video w-32 overflow-hidden rounded-2xl bg-black ring-2 ring-white/70 md:w-48",
              !(videos.screen && videos.camera) && "hidden"
            )}
          />

          {!hasVideo && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white">
              {status === "ENDED" ? (
                <>
                  <p className="text-5xl">👋</p>
                  <p className="font-display text-2xl">This class has ended</p>
                  <Button asChild className="rounded-full bg-white font-bold text-ink hover:bg-white/90">
                    <Link href="/dashboard/live">See other classes</Link>
                  </Button>
                </>
              ) : isTeacher ? (
                <>
                  <p className="text-5xl">🎥</p>
                  <p className="font-display text-2xl">Ready to teach?</p>
                  <p className="max-w-sm text-white/70">
                    Press <b>Go live</b> to turn on your camera and let students join.
                  </p>
                </>
              ) : status === "LIVE" ? (
                joined ? (
                  <>
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p className="text-white/80">Waiting for the teacher&apos;s video…</p>
                  </>
                ) : (
                  <>
                    <p className="text-5xl">📺</p>
                    <p className="font-display text-2xl">The class is live!</p>
                    <Button
                      onClick={() => void join()}
                      disabled={joining}
                      size="lg"
                      className="rounded-full bg-sun px-8 font-bold text-ink hover:bg-sun/90"
                    >
                      {joining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Radio className="mr-2 h-4 w-4" />}
                      Join class
                    </Button>
                  </>
                )
              ) : (
                <>
                  <p className="text-5xl">⏰</p>
                  <p className="font-display text-2xl">Class hasn&apos;t started yet</p>
                  <p className="text-white/70">
                    Starts{" "}
                    {scheduled.toLocaleString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    . This page will update when the teacher goes live.
                  </p>
                </>
              )}
            </div>
          )}

          {needsAudioUnlock && (
            <button
              onClick={() => setNeedsAudioUnlock(false)}
              className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink shadow"
            >
              <Volume2 className="h-4 w-4" /> Tap to turn on sound
            </button>
          )}

          {joined && connection !== "CONNECTED" && (
            <span className="absolute left-3 bottom-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              {connection === "RECONNECTING" ? "Reconnecting…" : connection.toLowerCase()}
            </span>
          )}

          {hasVideo && (
            <button
              onClick={() => containerRef.current?.requestFullscreen?.()}
              className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
              aria-label="Full screen"
            >
              <Maximize className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {isTeacher && status !== "ENDED" && (
            <>
              {status !== "LIVE" || !joined ? (
                <Button
                  onClick={goLive}
                  disabled={joining}
                  size="lg"
                  className="rounded-full bg-rose-500 px-6 font-bold hover:bg-rose-600"
                >
                  {joining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Radio className="mr-2 h-4 w-4" />}
                  {status === "LIVE" ? "Rejoin as host" : "Go live"}
                </Button>
              ) : null}
              {joined && (
                <>
                  <ControlButton on={micOn} onClick={toggleMic} onIcon={Mic} offIcon={MicOff} label={micOn ? "Mute" : "Unmute"} />
                  <ControlButton on={camOn} onClick={toggleCam} onIcon={Video} offIcon={VideoOff} label={camOn ? "Camera off" : "Camera on"} />
                  <ControlButton
                    on={!sharing}
                    onClick={sharing ? stopShare : startShare}
                    onIcon={MonitorUp}
                    offIcon={MonitorX}
                    label={sharing ? "Stop sharing" : "Share screen"}
                  />
                </>
              )}
              {status === "LIVE" && (
                <Button onClick={endClass} variant="destructive" size="lg" className="rounded-full font-bold">
                  <PhoneOff className="mr-2 h-4 w-4" /> End class
                </Button>
              )}
            </>
          )}
          {!isTeacher && joined && (
            <Button onClick={cleanup} variant="outline" size="lg" className="rounded-full font-bold">
              <PhoneOff className="mr-2 h-4 w-4" /> Leave
            </Button>
          )}
        </div>

        {liveClass.description && (
          <div className="rounded-3xl bg-white p-5 ring-1 ring-black/5">
            <p className="font-bold text-ink">About this class</p>
            <p className="mt-1 whitespace-pre-wrap text-ink/70">{liveClass.description}</p>
          </div>
        )}
      </div>

      <LiveChat liveId={liveClass.id} isTeacher={isTeacher} onStatus={onStatusFromChat} />
    </div>
  );
}

function ControlButton({
  on,
  onClick,
  onIcon: OnIcon,
  offIcon: OffIcon,
  label,
}: {
  on: boolean;
  onClick: () => void;
  onIcon: React.ComponentType<{ className?: string }>;
  offIcon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-12 w-12 items-center justify-center rounded-full border-2 transition-colors",
        on ? "bg-white text-ink hover:bg-muted" : "border-rose-500 bg-rose-500 text-white"
      )}
    >
      {on ? <OnIcon className="h-5 w-5" /> : <OffIcon className="h-5 w-5" />}
    </button>
  );
}
