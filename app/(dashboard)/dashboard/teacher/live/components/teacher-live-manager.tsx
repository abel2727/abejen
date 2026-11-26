"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { AlertTriangle, Loader2, Plus, Radio, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import LiveClassCard from "@/components/live/live-class-card";
import { GRADE8_SUBJECTS } from "@/app/constants";

type ClassRow = {
  id: string;
  title: string;
  subject: string | null;
  hostName: string | null;
  scheduledAt: string;
  durationMinutes: number;
  status: "SCHEDULED" | "LIVE" | "ENDED";
  course: { title: string } | null;
  messageCount: number;
};

function defaultStart() {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TeacherLiveManager({
  classes,
  courses,
  agoraReady,
}: {
  classes: ClassRow[];
  courses: { id: string; title: string }[];
  agoraReady: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const startNow = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "now";
    setSaving(true);
    try {
      const res = await fetch("/api/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          description: form.get("description") || undefined,
          subject: form.get("subject") || undefined,
          scheduledAt: startNow ? new Date().toISOString() : new Date(String(form.get("scheduledAt"))).toISOString(),
          durationMinutes: Number(form.get("durationMinutes") || 60),
          courseId: form.get("courseId") || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create the class");
      toast.success(startNow ? "Class created — opening your studio" : "Class scheduled");
      setOpen(false);
      if (startNow) router.push(`/dashboard/live/${data.id}`);
      else router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this class and its chat?")) return;
    setBusyId(id);
    const res = await fetch(`/api/live/${id}`, { method: "DELETE" });
    setBusyId(null);
    if (res.ok) {
      toast.success("Deleted");
      router.refresh();
    } else toast.error("Could not delete");
  }

  async function end(id: string) {
    setBusyId(id);
    const res = await fetch(`/api/live/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "end" }),
    });
    setBusyId(null);
    if (res.ok) router.refresh();
    else toast.error("Could not end the class");
  }

  const active = classes.filter((c) => c.status !== "ENDED");
  const ended = classes.filter((c) => c.status === "ENDED");

  return (
    <div className="space-y-8 p-4 md:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <div className="mr-auto">
          <h1 className="font-display text-3xl font-semibold text-ink">Teach live 🎥</h1>
          <p className="text-ink/60">Schedule classes, go live with camera &amp; screen share, and chat with students.</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="rounded-full bg-primary-500 font-bold hover:bg-primary-700">
              <Plus className="mr-1 h-5 w-5" /> New live class
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>New live class</DialogTitle>
              <DialogDescription>Students will see it in their Live classes page.</DialogDescription>
            </DialogHeader>
            <form onSubmit={create} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="title">Title *</Label>
                <Input id="title" name="title" required minLength={3} maxLength={120} placeholder="e.g. Unit 3: Linear equations revision" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="subject">Subject</Label>
                  <select id="subject" name="subject" className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                    <option value="">—</option>
                    {GRADE8_SUBJECTS.map((s) => (
                      <option key={s.key} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="durationMinutes">Length (minutes)</Label>
                  <Input id="durationMinutes" name="durationMinutes" type="number" min={10} max={300} defaultValue={60} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="scheduledAt">Starts at</Label>
                <Input id="scheduledAt" name="scheduledAt" type="datetime-local" defaultValue={defaultStart()} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="courseId">Who can join</Label>
                <select id="courseId" name="courseId" className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                  <option value="">All signed-in students (free)</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>Only students enrolled in: {c.title}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">What will you cover?</Label>
                <Textarea id="description" name="description" maxLength={1000} rows={3} />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button type="submit" value="schedule" variant="outline" disabled={saving} className="rounded-full font-bold">
                  Schedule
                </Button>
                <Button type="submit" value="now" disabled={saving} className="rounded-full bg-rose-500 font-bold hover:bg-rose-600">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Radio className="mr-2 h-4 w-4" />}
                  Start now
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!agoraReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm">
            Live video isn&apos;t configured. Add <code>NEXT_PUBLIC_AGORA_APP_ID</code> (and{" "}
            <code>AGORA_APP_CERTIFICATE</code> if your Agora project uses tokens) to your environment variables.
          </p>
        </div>
      )}

      <section>
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">Live &amp; upcoming</h2>
        {active.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed p-10 text-center text-ink/50">
            No classes yet. Create your first live class!
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {active.map((c) => (
              <LiveClassCard
                key={c.id}
                liveClass={{ ...c, scheduledAt: new Date(c.scheduledAt) }}
                actions={
                  <>
                    <Button asChild size="sm" className="rounded-full bg-rose-500 font-bold hover:bg-rose-600">
                      <Link href={`/dashboard/live/${c.id}`}>
                        <Radio className="mr-1 h-4 w-4" /> {c.status === "LIVE" ? "Open studio" : "Go to studio"}
                      </Link>
                    </Button>
                    {c.status === "LIVE" && (
                      <Button size="sm" variant="secondary" className="rounded-full font-bold" disabled={busyId === c.id} onClick={() => end(c.id)}>
                        End
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="rounded-full" disabled={busyId === c.id} onClick={() => remove(c.id)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </section>

      {ended.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-semibold text-ink">Finished</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {ended.map((c) => (
              <LiveClassCard
                key={c.id}
                liveClass={{ ...c, scheduledAt: new Date(c.scheduledAt) }}
                actions={
                  <>
                    <span className="text-xs text-ink/60">{c.messageCount} chat messages</span>
                    <Button size="sm" variant="ghost" className="ml-auto rounded-full" disabled={busyId === c.id} onClick={() => remove(c.id)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
