import { useEffect, useState } from "react"
import { FiCheck, FiRefreshCw, FiX } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"

import { generateQuiz } from "../../../services/operations/aiAPI"
import { cn, ErrorState, Modal, Spinner } from "../../ui"

export default function QuizModal({ open, onClose, courseId, lecture }) {
  const [state, setState] = useState({ loading: false, quiz: null, error: null })
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const load = async () => {
    setState({ loading: true, quiz: null, error: null })
    setAnswers({})
    setSubmitted(false)
    const res = await generateQuiz(courseId, { lectureId: lecture?._id })
    setState({ loading: false, quiz: res.ok ? res.quiz : null, error: res.ok ? null : res.message })
  }

  useEffect(() => {
    if (open) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lecture?._id])

  const { quiz } = state
  const score = quiz
    ? quiz.questions.reduce((s, q, i) => s + (answers[i] === q.answerIndex ? 1 : 0), 0)
    : 0

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="max-w-2xl"
      title={
        <span className="flex items-center gap-2">
          <HiSparkles className="text-brand-300" /> Practice quiz
        </span>
      }
    >
      {state.loading && (
        <div className="flex flex-col items-center gap-4 py-12 text-sm text-ink-300">
          <Spinner />
          Writing questions from {lecture ? `"${lecture.title}"` : "this course"}…
        </div>
      )}
      {state.error && <ErrorState message={state.error} onRetry={load} />}
      {quiz && (
        <div className="space-y-6">
          <p className="text-sm text-ink-300">{quiz.title}</p>
          {quiz.questions.map((q, qi) => (
            <div key={qi} className="space-y-3">
              <p className="font-medium text-white">
                {qi + 1}. {q.question}
              </p>
              <div className="grid gap-2">
                {q.options.map((opt, oi) => {
                  const chosen = answers[qi] === oi
                  const correct = q.answerIndex === oi
                  return (
                    <button
                      key={oi}
                      disabled={submitted}
                      onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition",
                        !submitted && chosen && "border-brand-400 bg-brand-500/15 text-white",
                        !submitted && !chosen && "border-ink-700 bg-ink-800/60 text-ink-200 hover:border-ink-500",
                        submitted && correct && "border-mint-400/60 bg-mint-400/10 text-white",
                        submitted && chosen && !correct && "border-rose-400/60 bg-rose-500/10 text-white",
                        submitted && !chosen && !correct && "border-ink-700 text-ink-400"
                      )}
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current text-xs">
                        {submitted && correct ? <FiCheck /> : submitted && chosen ? <FiX /> : String.fromCharCode(65 + oi)}
                      </span>
                      {opt}
                    </button>
                  )
                })}
              </div>
              {submitted && (
                <p className="rounded-lg bg-ink-800 px-3 py-2 text-xs leading-5 text-ink-300">
                  {q.explanation}
                </p>
              )}
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-ink-700 pt-4">
            {submitted ? (
              <p className="font-display text-lg font-bold">
                Score: <span className="gradient-text">{score} / {quiz.questions.length}</span>
              </p>
            ) : (
              <p className="text-sm text-ink-400">
                {Object.keys(answers).length} / {quiz.questions.length} answered
              </p>
            )}
            <div className="flex gap-2">
              <button onClick={load} className="btn-secondary btn-sm">
                <FiRefreshCw /> New quiz
              </button>
              {!submitted && (
                <button
                  onClick={() => setSubmitted(true)}
                  disabled={Object.keys(answers).length < quiz.questions.length}
                  className="btn-primary btn-sm"
                >
                  Check answers
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
