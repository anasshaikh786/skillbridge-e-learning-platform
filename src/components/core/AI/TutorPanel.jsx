import { useEffect, useRef, useState } from "react"
import { FiArrowUp, FiBookOpen, FiRotateCcw, FiSquare, FiX } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import { useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"

import { aiEndpoints } from "../../../services/apis"
import ChatMessage from "./ChatMessage"
import useChatStream from "./useChatStream"

/**
 * Course-scoped AI tutor. Answers are grounded in this course's content via
 * RAG on the server; numbered citations jump to the referenced lecture.
 */
export default function TutorPanel({ courseId, lecture, onClose }) {
  const navigate = useNavigate()
  const { courseSectionData } = useSelector((state) => state.viewCourse)
  const [input, setInput] = useState("")
  const scrollRef = useRef(null)
  const { messages, streaming, send, stop, reset } = useChatStream(
    aiEndpoints.TUTOR_API(courseId),
    { lectureId: lecture?._id }
  )

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages])

  const goToLecture = (src) => {
    if (!src.lectureId) return
    const section = courseSectionData.find((s) =>
      s.subSection.some((l) => l._id === src.lectureId)
    )
    if (section) {
      navigate(`/view-course/${courseId}/section/${section._id}/sub-section/${src.lectureId}`)
    }
  }

  const starters = [
    lecture && `Summarise "${lecture.title}" in 5 bullet points`,
    lecture && `Explain the hardest idea in "${lecture.title}" simply`,
    "What should I review before moving on?",
    "Give me a practice exercise for this topic",
  ].filter(Boolean)

  const submit = (e) => {
    e?.preventDefault()
    send(input)
    setInput("")
  }

  return (
    <aside className="flex h-full flex-col bg-ink-900">
      <div className="flex items-center gap-3 border-b border-ink-700 px-4 py-3">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-aqua-500 text-white">
          <HiSparkles />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">AI Tutor</p>
          <p className="text-[11px] text-ink-400">Answers from this course's material</p>
        </div>
        {messages.length > 0 && (
          <button onClick={reset} className="btn-ghost p-2" title="New chat" aria-label="New chat">
            <FiRotateCcw />
          </button>
        )}
        {onClose && (
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close tutor">
            <FiX />
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-ink-700 bg-ink-850 p-4 text-sm leading-6 text-ink-200">
              Stuck on something? Ask me anything about this course. I'll answer from the
              lectures and notes and cite where to look. 📚
            </div>
            <div className="grid gap-2">
              {starters.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-xl border border-ink-700 bg-ink-850 px-3 py-2 text-left text-xs text-ink-200 transition hover:border-brand-500/50 hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="space-y-2">
              <ChatMessage
                message={m}
                streaming={streaming && i === messages.length - 1}
                onCiteClick={goToLecture}
              />
              {m.role === "assistant" &&
                !(streaming && i === messages.length - 1) &&
                m.sources?.some((s) => m.content.includes(`[${s.id}]`)) && (
                  <div className="ml-10 flex flex-wrap gap-1.5">
                    {m.sources
                      .filter((s) => m.content.includes(`[${s.id}]`))
                      .map((s) => (
                        <button
                          key={s.id}
                          onClick={() => goToLecture(s)}
                          disabled={!s.lectureId}
                          className="inline-flex max-w-full items-center gap-1 rounded-lg border border-ink-700 bg-ink-850 px-2 py-1 text-[11px] text-ink-300 hover:border-brand-500/50 hover:text-white disabled:cursor-default"
                        >
                          <span className="font-semibold text-brand-300">[{s.id}]</span>
                          <FiBookOpen className="shrink-0" />
                          <span className="truncate">{s.title}</span>
                        </button>
                      ))}
                  </div>
                )}
            </div>
          ))
        )}
      </div>

      <form onSubmit={submit} className="border-t border-ink-700 p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-ink-600 bg-ink-850 p-1.5 focus-within:border-brand-400">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) submit(e)
            }}
            placeholder="Ask the tutor…"
            className="max-h-28 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-white placeholder:text-ink-400 focus:outline-none"
          />
          {streaming ? (
            <button type="button" onClick={stop} className="btn-secondary h-9 w-9 p-0" aria-label="Stop">
              <FiSquare />
            </button>
          ) : (
            <button type="submit" disabled={!input.trim()} className="btn-primary h-9 w-9 p-0" aria-label="Send">
              <FiArrowUp />
            </button>
          )}
        </div>
      </form>
    </aside>
  )
}
