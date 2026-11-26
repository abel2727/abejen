"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

/** Normalises \( \) and \[ \] LaTeX delimiters (common in model output) to $ / $$. */
function normaliseMath(text: string) {
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => `$$${m}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => `$${m}$`);
}

export default function MarkdownAnswer({ text }: { text: string }) {
  return (
    <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none prose-p:my-2 prose-li:my-0.5 prose-headings:font-display prose-headings:text-ink prose-strong:text-ink prose-pre:bg-ink prose-pre:text-white">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
        {normaliseMath(text)}
      </ReactMarkdown>
    </div>
  );
}
