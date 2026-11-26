"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUp, Camera, ImagePlus, Loader2, RotateCcw, Square, X } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { GRADE8_SUBJECTS } from "@/app/constants";
import { fileToResizedDataUrl } from "@/lib/ai/resize-image";
import MarkdownAnswer from "@/components/ai/markdown-answer";

type Msg = { id: string; role: "user" | "assistant"; content: string; image?: string };

const STARTERS = [
  { emoji: "➗", text: "Explain how to solve 2x − 7 = 11 step by step" },
  { emoji: "🔬", text: "What is the difference between physical and chemical change?" },
  { emoji: "📖", text: "When do I use present perfect tense? Give examples" },
  { emoji: "🌍", text: "Why does Ethiopia have different climate zones?" },
];

const uid = () => Math.random().toString(36).slice(2);

export default function AskAiChat({ firstName }: { firstName?: string | null }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch("/api/ai/ask")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (!d.configured) toast.error("AI is not set up yet. Ask your admin to add an AI API key.");
        if (Number.isFinite(d.limit) && d.limit > 0) setRemaining(Math.max(0, d.limit - d.used));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function attach(file: File | undefined | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a picture (JPG or PNG).");
      return;
    }
    try {
      setImage(await fileToResizedDataUrl(file));
    } catch {
      toast.error("Could not read that picture. Try another one.");
    }
  }

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if ((!content && !image) || loading) return;

    const userMsg: Msg = { id: uid(), role: "user", content, image: image ?? undefined };
    const assistantMsg: Msg = { id: uid(), role: "assistant", content: "" };
    const next = [...messages, userMsg];
    setMessages([...next, assistantMsg]);
    setInput("");
    setImage(null);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          messages: next.map(({ role, content, image }) => ({ role, content, image })),
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      const left = res.headers.get("X-AI-Remaining");
      if (left && left !== "Infinity") setRemaining(Number(left));

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsg.id ? { ...m, content: answer } : m))
        );
      }
      if (!answer.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id ? { ...m, content: "Hmm, I couldn't come up with an answer. Please try asking again." } : m
          )
        );
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const message = err instanceof Error ? err.message : "Something went wrong.";
      toast.error(message);
      setMessages((prev) => prev.filter((m) => m.id !== assistantMsg.id));
    } finally {
      setLoading(false);
      abortRef.current = null;
      textareaRef.current?.focus();
    }
  }

  function stop() {
    abortRef.current?.abort();
    setLoading(false);
  }

  function reset() {
    stop();
    setMessages([]);
    setImage(null);
    setInput("");
  }

  return (
    <div
      className="relative flex h-[calc(100dvh-var(--header-height)-1rem)] flex-col"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        attach(e.dataTransfer.files?.[0]);
      }}
    >
      {dragging && (
        <div className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-3xl border-4 border-dashed border-primary-500 bg-primary-50/90 font-display text-2xl text-primary-700">
          Drop your picture here 📷
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 md:px-6">
        <div className="mr-auto">
          <h1 className="font-display text-xl font-semibold text-ink md:text-2xl">Ask Abejen AI 🤖</h1>
          <p className="text-xs text-ink/60">
            Type a question or snap a photo of your homework.
            {remaining !== null && <> · <b>{remaining}</b> questions left today</>}
          </p>
        </div>
        {messages.length > 0 && (
          <button onClick={reset} className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-bold hover:bg-muted">
            <RotateCcw className="h-4 w-4" /> New chat
          </button>
        )}
      </div>

      {/* Subject chips */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3 md:px-6">
        {GRADE8_SUBJECTS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSubject(subject === s.name ? undefined : s.name)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-sm font-bold transition-colors",
              subject === s.name ? "border-primary-500 bg-primary-500 text-white" : "bg-white hover:bg-primary-50"
            )}
          >
            <span aria-hidden>{s.emoji}</span> {s.name}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 md:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center pt-6 text-center md:pt-12">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-500 text-4xl shadow-lg">🤖</div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-ink md:text-3xl">
              Selam{firstName ? `, ${firstName}` : ""}! What are we learning today?
            </h2>
            <p className="mt-2 max-w-md text-ink/60">
              I explain things step by step and help you understand — not just copy the answer.
            </p>
            <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button
                  key={s.text}
                  onClick={() => send(s.text)}
                  className="rounded-2xl border bg-white p-4 text-left text-sm font-semibold text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md"
                >
                  <span className="mr-1 text-lg" aria-hidden>{s.emoji}</span> {s.text}
                </button>
              ))}
            </div>
            <button
              onClick={() => cameraRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-sun px-5 py-2.5 font-bold text-ink shadow-sm hover:bg-sun/90"
            >
              <Camera className="h-5 w-5" /> Take a photo of a question
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-5 pt-2">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] space-y-2 rounded-3xl rounded-br-md bg-primary-500 px-4 py-3 text-white">
                    {m.image && (
                      <Image
                        src={m.image}
                        alt="Your picture"
                        width={320}
                        height={240}
                        unoptimized
                        className="max-h-64 w-auto rounded-2xl object-contain"
                      />
                    )}
                    {m.content && <p className="whitespace-pre-wrap">{m.content}</p>}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-lg">🤖</div>
                  <div className="min-w-0 flex-1 rounded-3xl rounded-tl-md bg-white px-4 py-3 shadow-sm ring-1 ring-black/5">
                    {m.content ? (
                      <MarkdownAnswer text={m.content} />
                    ) : (
                      <span className="inline-flex items-center gap-2 text-ink/60">
                        <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
                      </span>
                    )}
                  </div>
                </div>
              )
            )}
            <p className="text-center text-xs text-ink/40">
              Abejen AI can make mistakes. Check important answers with your teacher or textbook.
            </p>
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="border-t bg-white/80 px-3 py-3 backdrop-blur md:px-6">
        <div className="mx-auto max-w-3xl">
          {image && (
            <div className="relative mb-2 inline-block">
              <Image src={image} alt="Picture to send" width={96} height={96} unoptimized className="h-24 w-24 rounded-2xl object-cover ring-2 ring-primary-200" />
              <button
                onClick={() => setImage(null)}
                className="absolute -right-2 -top-2 rounded-full bg-ink p-1 text-white"
                aria-label="Remove picture"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2 rounded-3xl border-2 bg-white p-2 focus-within:border-primary-500">
            <button
              onClick={() => cameraRef.current?.click()}
              className="rounded-2xl p-2 text-ink/60 hover:bg-primary-50 hover:text-primary-700 md:hidden"
              aria-label="Take a photo"
            >
              <Camera className="h-5 w-5" />
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="rounded-2xl p-2 text-ink/60 hover:bg-primary-50 hover:text-primary-700"
              aria-label="Upload a picture"
            >
              <ImagePlus className="h-5 w-5" />
            </button>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              onPaste={(e) => {
                const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith("image/"));
                if (file) {
                  e.preventDefault();
                  attach(file);
                }
              }}
              rows={1}
              placeholder={image ? "What do you need help with in this picture?" : "Ask anything about your Grade 8 subjects…"}
              className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2 text-base outline-none placeholder:text-ink/40"
            />
            {loading ? (
              <button onClick={stop} className="rounded-2xl bg-ink p-2.5 text-white" aria-label="Stop">
                <Square className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={() => send()}
                disabled={!input.trim() && !image}
                className="rounded-2xl bg-primary-500 p-2.5 text-white transition-colors hover:bg-primary-700 disabled:opacity-40"
                aria-label="Send"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
    </div>
  );
}
