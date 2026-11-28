import ReactMarkdown from "react-markdown"
import { HiSparkles } from "react-icons/hi2"

import { cn } from "../../ui"

// Turn "[1]" / "[2][3]" citations into links we can render as chips
const linkifyCitations = (text) =>
  text.replace(/\[(\d{1,2})\](?!\()/g, (_, n) => `[\\[${n}\\]](#cite-${n})`)

export function TypingDots() {
  return (
    <span className="inline-flex gap-1 py-2">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-300"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  )
}

export default function ChatMessage({ message, onCiteClick, streaming }) {
  const isUser = message.role === "user"

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-gradient-to-br from-brand-500 to-brand-600 px-4 py-2.5 text-sm text-white">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3">
      <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-aqua-500 text-xs text-white">
        <HiSparkles />
      </span>
      <div
        className={cn(
          "min-w-0 flex-1 rounded-2xl rounded-tl-md border px-4 py-2",
          message.error
            ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
            : "border-ink-700 bg-ink-800/70"
        )}
      >
        {!message.content && streaming ? (
          <TypingDots />
        ) : (
          <div className="prose-sb text-sm">
            <ReactMarkdown
              components={{
                a: ({ href, children }) => {
                  if (href?.startsWith("#cite-")) {
                    const id = Number(href.slice(6))
                    const src = message.sources?.find((s) => s.id === id)
                    return (
                      <button
                        type="button"
                        title={src?.title}
                        onClick={() => src && onCiteClick?.(src)}
                        className="mx-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-brand-500/20 px-1 align-text-top text-[11px] font-semibold text-brand-200 no-underline hover:bg-brand-500/40"
                      >
                        {id}
                      </button>
                    )
                  }
                  return (
                    <a href={href} target="_blank" rel="noreferrer">
                      {children}
                    </a>
                  )
                },
              }}
            >
              {linkifyCitations(message.content)}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  )
}
