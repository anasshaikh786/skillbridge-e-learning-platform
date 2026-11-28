import { useEffect, useRef, useState } from "react"
import { FiArrowUp, FiRotateCcw, FiSquare, FiX } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import { Link } from "react-router-dom"

import { aiEndpoints } from "../../../services/apis"
import { getAIStatus } from "../../../services/operations/aiAPI"
import { cn, formatPrice } from "../../ui"
import ChatMessage from "./ChatMessage"
import useChatStream from "./useChatStream"

const STARTERS = [
  "I'm a beginner. Where should I start?",
  "I want to become a full-stack developer",
  "Which course helps me build AI apps?",
  "Help me prepare for coding interviews",
]

// Show catalog cards for courses the advisor actually mentioned
const mentionedCourses = (message) =>
  (message.sources || []).filter((c) =>
    message.content.toLowerCase().includes(c.courseName.toLowerCase())
  )

export default function AdvisorWidget() {
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(null)
  const [input, setInput] = useState("")
  const { messages, streaming, send, stop, reset } = useChatStream(aiEndpoints.ADVISOR_API)
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (open && enabled === null) getAIStatus().then((s) => setEnabled(Boolean(s?.enabled)))
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
  }, [open, enabled])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages])

  const submit = (e) => {
    e?.preventDefault()
    send(input)
    setInput("")
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-500 to-aqua-500 px-4 py-3 text-sm font-semibold text-white shadow-glow transition hover:scale-105",
          open && "pointer-events-none scale-90 opacity-0"
        )}
        aria-label="Open AI course advisor"
      >
        <HiSparkles className="text-lg" />
        <span className="hidden sm:inline">Ask AI Advisor</span>
      </button>

      {open && (
        <div className="fixed inset-x-3 bottom-3 z-50 flex h-[min(620px,calc(100vh-24px))] animate-fade-up flex-col overflow-hidden rounded-3xl border border-ink-700 bg-ink-900/95 shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:w-[400px]">
          <div className="flex items-center gap-3 border-b border-ink-700 bg-gradient-to-r from-brand-500/15 to-aqua-500/10 px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-aqua-500 text-white">
              <HiSparkles />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Course Advisor</p>
              <p className="text-xs text-ink-300">AI · recommends from our catalog</p>
            </div>
            {messages.length > 0 && (
              <button onClick={reset} className="btn-ghost p-2" title="New chat" aria-label="New chat">
                <FiRotateCcw />
              </button>
            )}
            <button onClick={() => setOpen(false)} className="btn-ghost p-2" aria-label="Close">
              <FiX />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {enabled === false ? (
              <p className="rounded-xl border border-ink-700 bg-ink-800 p-4 text-sm text-ink-300">
                The AI advisor isn't configured on this server yet. Browse the{" "}
                <Link to="/catalog" className="text-aqua-300 underline" onClick={() => setOpen(false)}>
                  full catalog
                </Link>{" "}
                instead.
              </p>
            ) : messages.length === 0 ? (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-ink-200">
                  Hi! Tell me what you want to learn or the job you're aiming for, and I'll
                  suggest courses and a learning path. 👋
                </p>
                <div className="grid gap-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-xl border border-ink-700 bg-ink-800/60 px-3 py-2 text-left text-sm text-ink-200 transition hover:border-brand-500/50 hover:text-white"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} className="space-y-2">
                  <ChatMessage message={m} streaming={streaming && i === messages.length - 1} />
                  {m.role === "assistant" &&
                    !(streaming && i === messages.length - 1) &&
                    mentionedCourses(m).map((c) => (
                      <Link
                        key={c._id}
                        to={`/courses/${c._id}`}
                        onClick={() => setOpen(false)}
                        className="ml-10 flex items-center gap-3 rounded-xl border border-ink-700 bg-ink-850 p-2 transition hover:border-brand-500/50"
                      >
                        {c.thumbnail && (
                          <img src={c.thumbnail} alt="" className="h-10 w-16 rounded-lg object-cover" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white">{c.courseName}</p>
                          <p className="text-[11px] text-ink-400">
                            {c.level} · {formatPrice(c.price)}
                          </p>
                        </div>
                      </Link>
                    ))}
                </div>
              ))
            )}
          </div>

          <form onSubmit={submit} className="border-t border-ink-700 p-3">
            <div className="flex items-end gap-2 rounded-2xl border border-ink-600 bg-ink-850 p-1.5 focus-within:border-brand-400">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                disabled={enabled === false}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) submit(e)
                }}
                placeholder="Ask about courses or career paths…"
                className="max-h-28 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-white placeholder:text-ink-400 focus:outline-none"
              />
              {streaming ? (
                <button type="button" onClick={stop} className="btn-secondary h-9 w-9 p-0" aria-label="Stop">
                  <FiSquare />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() || enabled === false}
                  className="btn-primary h-9 w-9 p-0"
                  aria-label="Send"
                >
                  <FiArrowUp />
                </button>
              )}
            </div>
            <p className="mt-1.5 text-center text-[10px] text-ink-500">
              AI can make mistakes. Check course pages for details.
            </p>
          </form>
        </div>
      )}
    </>
  )
}
