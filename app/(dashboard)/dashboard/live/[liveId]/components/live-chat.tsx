"use client";

import { useEffect, useRef, useState } from "react";
import { SendHorizonal } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

type Status = "SCHEDULED" | "LIVE" | "ENDED";
type Message = {
  id: string;
  userName: string;
  text: string;
  isTeacher: boolean;
  createdAt: string;
  mine: boolean;
};

const POLL_MS = 3000;

export default function LiveChat({
  liveId,
  isTeacher,
  onStatus,
}: {
  liveId: string;
  isTeacher: boolean;
  onStatus: (s: Status) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const lastRef = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const qs = lastRef.current ? `?after=${encodeURIComponent(lastRef.current)}` : "";
        const res = await fetch(`/api/live/${liveId}/messages${qs}`, { cache: "no-store" });
        if (res.ok) {
          const data: { status: Status; messages: Message[] } = await res.json();
          onStatusRef.current(data.status);
          if (data.messages.length) {
            lastRef.current = data.messages[data.messages.length - 1].createdAt;
            setMessages((prev) => {
              const seen = new Set(prev.map((m) => m.id));
              return [...prev, ...data.messages.filter((m) => !seen.has(m.id))];
            });
          }
        }
      } catch {
        // network blip — try again next tick
      }
      if (!stopped) timer = setTimeout(poll, document.hidden ? POLL_MS * 3 : POLL_MS);
    }

    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [liveId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/live/${liveId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Message not sent");
      setText("");
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      lastRef.current = data.createdAt;
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <aside className="flex h-[480px] w-full flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 xl:h-[calc(100dvh-var(--header-height)-3rem)] xl:w-[360px]">
      <div className="border-b px-4 py-3">
        <p className="font-display text-lg font-semibold text-ink">Class chat 💬</p>
        <p className="text-xs text-ink/50">
          {isTeacher ? "Answer students' questions here." : "Ask the teacher a question. Be kind!"}
        </p>
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="pt-10 text-center text-sm text-ink/40">No messages yet. Say hi 👋</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex flex-col", m.mine && "items-end")}>
            <span className={cn("mb-0.5 text-xs font-bold", m.isTeacher ? "text-rose-600" : "text-ink/50")}>
              {m.mine ? "You" : m.userName}
            </span>
            <span
              className={cn(
                "max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm",
                m.isTeacher
                  ? "bg-rose-50 text-ink ring-1 ring-rose-200"
                  : m.mine
                    ? "bg-primary-500 text-white"
                    : "bg-primary-50 text-ink"
              )}
            >
              {m.text}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Type a message…"
          className="flex-1 rounded-full border-2 px-4 py-2 text-sm outline-none focus:border-primary-500"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="rounded-full bg-primary-500 p-2.5 text-white hover:bg-primary-700 disabled:opacity-40"
          aria-label="Send"
        >
          <SendHorizonal className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
