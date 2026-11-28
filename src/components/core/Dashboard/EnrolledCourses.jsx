import { useCallback, useEffect, useState } from "react"
import { FiBookOpen, FiClock, FiPlayCircle } from "react-icons/fi"
import { Link } from "react-router-dom"

import { errorMessage } from "../../../services/apiConnector"
import { getUserEnrolledCourses } from "../../../services/operations/profileAPI"
import { cn, EmptyState, ErrorState, PageHeader, ProgressBar } from "../../ui"

const lectureUrl = (course) => {
  const section = course.courseContent?.find((s) => s.subSection?.length)
  const lecture = section?.subSection?.[0]
  return section ? `/view-course/${course._id}/section/${section._id}/sub-section/${lecture._id}` : null
}

const TABS = [
  ["all", "All"],
  ["progress", "In progress"],
  ["done", "Completed"],
]

export default function EnrolledCourses() {
  const [state, setState] = useState({ loading: true, courses: [], error: null })
  const [tab, setTab] = useState("all")

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      setState({ loading: false, courses: await getUserEnrolledCourses(), error: null })
    } catch (e) {
      setState({ loading: false, courses: [], error: errorMessage(e) })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = state.courses.filter((c) =>
    tab === "done" ? c.progressPercentage >= 100 : tab === "progress" ? c.progressPercentage < 100 : true
  )

  return (
    <div>
      <PageHeader title="My learning" subtitle="Pick up where you left off." />
      <div className="mb-6 flex gap-2">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition",
              tab === key ? "border-brand-400 bg-brand-500/15 text-white" : "border-ink-700 text-ink-300 hover:text-white"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {state.loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        </div>
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FiBookOpen}
          title={state.courses.length ? "Nothing here yet" : "You haven't enrolled in a course"}
          description={state.courses.length ? "Try another tab." : "Find something you love in the catalog. There are free courses too!"}
          action={!state.courses.length && <Link to="/catalog" className="btn-primary">Browse courses</Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((course) => {
            const url = lectureUrl(course)
            const done = course.progressPercentage >= 100
            return (
              <div key={course._id} className="card group flex gap-4 p-3 transition hover:border-brand-500/40">
                <img src={course.thumbnail} alt="" className="h-24 w-32 shrink-0 rounded-xl object-cover" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="line-clamp-2 text-sm font-semibold text-white">{course.courseName}</h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink-400">
                    <FiClock /> {course.totalDuration} · {course.completedLectures}/{course.totalLectures} lectures
                  </p>
                  <div className="mt-auto space-y-2 pt-2">
                    <div className="flex items-center gap-2">
                      <ProgressBar value={course.progressPercentage} />
                      <span className="text-xs text-ink-300">{Math.round(course.progressPercentage)}%</span>
                    </div>
                    {url ? (
                      <Link to={url} className="btn-secondary btn-sm w-full">
                        <FiPlayCircle /> {done ? "Review" : course.completedLectures ? "Continue" : "Start"}
                      </Link>
                    ) : (
                      <span className="text-xs text-ink-500">Content coming soon</span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
