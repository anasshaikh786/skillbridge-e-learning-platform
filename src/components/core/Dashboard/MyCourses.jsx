import { useCallback, useEffect, useState } from "react"
import { FiClock, FiEdit2, FiEye, FiLayers, FiPlus, FiTrash2 } from "react-icons/fi"
import { Link, useNavigate } from "react-router-dom"

import { errorMessage } from "../../../services/apiConnector"
import { deleteCourse, fetchInstructorCourses } from "../../../services/operations/courseDetailsAPI"
import { formattedDate } from "../../../utils/dateFormatter"
import { cn, ConfirmationModal, EmptyState, ErrorState, formatPrice, PageHeader } from "../../ui"

export default function MyCourses() {
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, courses: [], error: null })
  const [modal, setModal] = useState(null)

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      setState({ loading: false, courses: await fetchInstructorCourses(), error: null })
    } catch (e) {
      setState({ loading: false, courses: [], error: errorMessage(e) })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const confirmDelete = (course) =>
    setModal({
      text1: `Delete "${course.courseName}"?`,
      text2: "All sections, lectures, reviews and student progress will be removed. This can't be undone.",
      btn1Text: "Delete",
      btn2Text: "Cancel",
      danger: true,
      btn1Handler: async () => {
        setModal(null)
        if (await deleteCourse({ courseId: course._id })) load()
      },
      btn2Handler: () => setModal(null),
    })

  return (
    <div>
      <PageHeader
        title="My courses"
        subtitle="Create, edit and publish your courses."
        actions={
          <Link to="/dashboard/add-course" className="btn-primary">
            <FiPlus /> New course
          </Link>
        }
      />
      {state.loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : state.courses.length === 0 ? (
        <EmptyState
          icon={FiLayers}
          title="No courses yet"
          description="Your courses will appear here once you create them."
          action={<Link to="/dashboard/add-course" className="btn-primary"><FiPlus /> Create a course</Link>}
        />
      ) : (
        <ul className="space-y-3">
          {state.courses.map((c) => (
            <li key={c._id} className="card flex flex-col gap-4 p-4 sm:flex-row">
              <img src={c.thumbnail} alt="" className="aspect-video w-full rounded-xl object-cover sm:w-48" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start gap-3">
                  <h3 className="flex-1 font-semibold text-white">{c.courseName}</h3>
                  <span
                    className={cn(
                      "chip shrink-0",
                      c.status === "Published" ? "border-mint-400/30 bg-mint-400/10 text-mint-400" : "border-amber-400/30 bg-amber-400/10 text-amber-400"
                    )}
                  >
                    {c.status}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-ink-400">{c.courseDescription}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 text-xs text-ink-400">
                  <span>{formatPrice(c.price)}</span>
                  <span className="flex items-center gap-1"><FiLayers /> {c.lectureCount} lectures</span>
                  <span className="flex items-center gap-1"><FiClock /> {c.totalDuration}</span>
                  <span>{c.studentsEnroled?.length || 0} students</span>
                  <span>Created {formattedDate(c.createdAt)}</span>
                  <div className="ml-auto flex gap-1">
                    {c.status === "Published" && (
                      <Link to={`/courses/${c._id}`} className="btn-ghost btn-sm" title="View">
                        <FiEye />
                      </Link>
                    )}
                    <button onClick={() => navigate(`/dashboard/edit-course/${c._id}`)} className="btn-ghost btn-sm" title="Edit">
                      <FiEdit2 /> Edit
                    </button>
                    <button onClick={() => confirmDelete(c)} className="btn-ghost btn-sm text-rose-300" title="Delete">
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmationModal modalData={modal} />
    </div>
  )
}
