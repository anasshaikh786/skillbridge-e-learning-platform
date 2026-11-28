import { useMemo, useRef, useState } from "react"
import { FiCheck, FiChevronLeft, FiChevronRight, FiRotateCcw } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import ReactMarkdown from "react-markdown"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useParams } from "react-router-dom"

import { markLectureAsComplete } from "../../../services/operations/courseDetailsAPI"
import { setCompletedLectures } from "../../../slices/viewCourseSlice"
import { ACCOUNT_TYPE } from "../../../utils/constants"
import QuizModal from "../AI/QuizModal"
import { cn, InlineSpinner } from "../../ui"

export default function VideoDetails() {
  const { courseId, sectionId, subSectionId } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const videoRef = useRef(null)
  const { user } = useSelector((state) => state.profile)
  const { courseSectionData, completedLectures } = useSelector((state) => state.viewCourse)
  const [ended, setEnded] = useState(false)
  const [marking, setMarking] = useState(false)
  const [quizOpen, setQuizOpen] = useState(false)
  const [tab, setTab] = useState("overview")

  // Flatten the curriculum once so prev/next is a simple index lookup
  const flat = useMemo(
    () => courseSectionData.flatMap((s) => s.subSection.map((l) => ({ sectionId: s._id, sectionName: s.sectionName, lecture: l }))),
    [courseSectionData]
  )
  const index = flat.findIndex((x) => x.lecture._id === subSectionId && x.sectionId === sectionId)
  const current = flat[index]
  const prev = flat[index - 1]
  const next = flat[index + 1]

  if (!current) {
    return <p className="p-10 text-center text-ink-400">Lecture not found.</p>
  }

  const { lecture } = current
  const done = completedLectures.includes(lecture._id)
  const isStudent = user?.accountType === ACCOUNT_TYPE.STUDENT
  const go = (item) => {
    setEnded(false)
    setTab("overview")
    navigate(`/view-course/${courseId}/section/${item.sectionId}/sub-section/${item.lecture._id}`)
  }

  const markComplete = async () => {
    setMarking(true)
    const completed = await markLectureAsComplete({ courseId, subsectionId: lecture._id })
    setMarking(false)
    if (completed) dispatch(setCompletedLectures(completed.map(String)))
  }

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <div className="relative overflow-hidden rounded-2xl border border-ink-800 bg-black">
        <video
          key={lecture._id}
          ref={videoRef}
          src={lecture.videoUrl}
          controls
          playsInline
          className="aspect-video w-full"
          onEnded={() => setEnded(true)}
          onPlay={() => setEnded(false)}
        />
        {ended && (
          <div className="absolute inset-0 grid place-items-center bg-ink-950/85 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3 p-4 text-center">
              <p className="font-display text-xl font-bold">Nice work! 🎉</p>
              <div className="flex flex-wrap justify-center gap-2">
                {isStudent && !done && (
                  <button onClick={markComplete} disabled={marking} className="btn-primary">
                    {marking ? <InlineSpinner /> : <><FiCheck /> Mark as complete</>}
                  </button>
                )}
                <button
                  onClick={() => {
                    videoRef.current.currentTime = 0
                    videoRef.current.play()
                  }}
                  className="btn-secondary"
                >
                  <FiRotateCcw /> Rewatch
                </button>
                <button onClick={() => setQuizOpen(true)} className="btn-secondary">
                  <HiSparkles /> Quiz me
                </button>
                {next && (
                  <button onClick={() => go(next)} className="btn-secondary">
                    Next lecture <FiChevronRight />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-wider text-ink-400">{current.sectionName}</p>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">{lecture.title}</h1>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {isStudent &&
            (done ? (
              <span className="chip border-mint-400/30 bg-mint-400/10 py-2 text-mint-400">
                <FiCheck /> Completed
              </span>
            ) : (
              <button onClick={markComplete} disabled={marking} className="btn-secondary btn-sm">
                {marking ? <InlineSpinner /> : <><FiCheck /> Mark complete</>}
              </button>
            ))}
          <button onClick={() => setQuizOpen(true)} className="btn-secondary btn-sm">
            <HiSparkles className="text-brand-300" /> Practice quiz
          </button>
        </div>
      </div>

      <div className="mt-6 flex gap-1 border-b border-ink-800">
        {[
          ["overview", "Overview"],
          ["notes", "Lecture notes"],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition",
              tab === k ? "border-brand-400 text-white" : "border-transparent text-ink-400 hover:text-white"
            )}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="py-5">
        {tab === "overview" ? (
          <p className="leading-7 text-ink-200">{lecture.description}</p>
        ) : lecture.notes?.trim() ? (
          <div className="prose-sb">
            <ReactMarkdown>{lecture.notes}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm text-ink-400">
            No notes for this lecture. Try asking the AI tutor for a summary instead.
          </p>
        )}
      </div>

      <div className="flex justify-between gap-3 border-t border-ink-800 pt-5">
        <button onClick={() => prev && go(prev)} disabled={!prev} className="btn-secondary">
          <FiChevronLeft /> Previous
        </button>
        <button onClick={() => next && go(next)} disabled={!next} className="btn-primary">
          Next <FiChevronRight />
        </button>
      </div>

      <QuizModal open={quizOpen} onClose={() => setQuizOpen(false)} courseId={courseId} lecture={lecture} />
    </div>
  )
}
