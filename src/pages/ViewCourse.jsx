import { useCallback, useEffect, useState } from "react"
import { FiArrowLeft, FiList, FiStar, FiX } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import { useDispatch, useSelector } from "react-redux"
import { Link, Navigate, Outlet, useParams } from "react-router-dom"

import TutorPanel from "../components/core/AI/TutorPanel"
import CourseReviewModal from "../components/core/ViewCourse/CourseReviewModal"
import VideoDetailsSidebar from "../components/core/ViewCourse/VideoDetailsSidebar"
import { cn, ErrorState, PageLoader, ProgressBar } from "../components/ui"
import { errorMessage } from "../services/apiConnector"
import { getFullDetailsOfCourse } from "../services/operations/courseDetailsAPI"
import {
  setCompletedLectures,
  setCourseSectionData,
  setEntireCourseData,
  setTotalNoOfLectures,
} from "../slices/viewCourseSlice"
import { ACCOUNT_TYPE } from "../utils/constants"

export default function ViewCourse() {
  const { courseId, subSectionId } = useParams()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.profile)
  const { courseEntireData, courseSectionData, completedLectures, totalNoOfLectures } = useSelector(
    (state) => state.viewCourse
  )
  const [state, setState] = useState({ loading: true, error: null })
  const [reviewOpen, setReviewOpen] = useState(false)
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [tutorOpen, setTutorOpen] = useState(() => window.innerWidth >= 1280)

  const load = useCallback(async () => {
    setState({ loading: true, error: null })
    try {
      const data = await getFullDetailsOfCourse(courseId)
      const content = data.courseDetails.courseContent
      dispatch(setCourseSectionData(content))
      dispatch(setEntireCourseData(data.courseDetails))
      dispatch(setCompletedLectures(data.completedVideos.map(String)))
      dispatch(setTotalNoOfLectures(content.reduce((n, s) => n + s.subSection.length, 0)))
      setState({ loading: false, error: null })
    } catch (e) {
      setState({ loading: false, error: errorMessage(e, "Could not open this course") })
    }
  }, [courseId, dispatch])

  useEffect(() => {
    load()
  }, [load])

  // Close the mobile outline after picking a lecture
  useEffect(() => {
    setOutlineOpen(false)
  }, [subSectionId])

  if (state.loading) return <PageLoader label="Opening course…" />
  if (state.error) {
    return (
      <div className="container-x py-20">
        <ErrorState message={state.error} onRetry={load} />
        <div className="mt-4 text-center">
          <Link to={`/courses/${courseId}`} className="text-sm text-aqua-300 hover:underline">View course page</Link>
        </div>
      </div>
    )
  }

  // /view-course/:id with no lecture -> first unfinished lecture
  if (!subSectionId) {
    const all = courseSectionData.flatMap((s) => s.subSection.map((l) => ({ s, l })))
    const target = all.find(({ l }) => !completedLectures.includes(l._id)) || all[0]
    if (!target) return <ErrorState message="This course has no lectures yet." />
    return <Navigate to={`/view-course/${courseId}/section/${target.s._id}/sub-section/${target.l._id}`} replace />
  }

  const lecture = courseSectionData.flatMap((s) => s.subSection).find((l) => l._id === subSectionId)
  const progress = totalNoOfLectures ? (completedLectures.length / totalNoOfLectures) * 100 : 0
  const isStudent = user?.accountType === ACCOUNT_TYPE.STUDENT

  return (
    <div className="flex h-screen flex-col bg-ink-950">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-ink-800 bg-ink-900 px-3 sm:px-4">
        <Link
          to={isStudent ? "/dashboard/enrolled-courses" : "/dashboard/my-courses"}
          className="btn-ghost p-2"
          aria-label="Back to dashboard"
        >
          <FiArrowLeft />
        </Link>
        <button onClick={() => setOutlineOpen(true)} className="btn-ghost p-2 lg:hidden" aria-label="Course outline">
          <FiList />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{courseEntireData.courseName}</p>
          <div className="hidden items-center gap-2 sm:flex">
            <ProgressBar value={progress} className="w-40" />
            <span className="text-[11px] text-ink-400">
              {completedLectures.length}/{totalNoOfLectures} complete
            </span>
          </div>
        </div>
        {isStudent && (
          <button onClick={() => setReviewOpen(true)} className="btn-ghost btn-sm hidden sm:inline-flex">
            <FiStar /> Review
          </button>
        )}
        <button
          onClick={() => setTutorOpen((v) => !v)}
          className={cn("btn-sm", tutorOpen ? "btn-primary" : "btn-secondary")}
        >
          <HiSparkles /> <span className="hidden sm:inline">AI Tutor</span>
        </button>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Outline: sidebar on desktop, drawer on mobile */}
        <div
          className={cn(
            "z-30 w-80 shrink-0 border-r border-ink-800 bg-ink-900",
            "fixed inset-y-0 left-0 transition-transform lg:static lg:translate-x-0",
            outlineOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-ink-800 px-4 py-3 lg:hidden">
            <span className="text-sm font-semibold">Course content</span>
            <button onClick={() => setOutlineOpen(false)} className="btn-ghost p-2" aria-label="Close"><FiX /></button>
          </div>
          <VideoDetailsSidebar />
        </div>
        {outlineOpen && <div className="fixed inset-0 z-20 bg-ink-950/60 lg:hidden" onClick={() => setOutlineOpen(false)} />}

        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {tutorOpen && (
          <div className="fixed inset-0 z-40 sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[400px] xl:static xl:z-auto xl:w-[380px] xl:shrink-0 xl:border-l xl:border-ink-800">
            <TutorPanel courseId={courseId} lecture={lecture} onClose={() => setTutorOpen(false)} />
          </div>
        )}
      </div>

      {reviewOpen && <CourseReviewModal onClose={() => setReviewOpen(false)} />}
    </div>
  )
}
