import { useState } from "react"
import { FiArrowLeft, FiCheckCircle, FiCircle } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"

import { editCourseDetails } from "../../../../../services/operations/courseDetailsAPI"
import { resetCourseState, setStep } from "../../../../../slices/courseSlice"
import { COURSE_STATUS } from "../../../../../utils/constants"
import { cn, formatPrice, InlineSpinner } from "../../../../ui"

export default function PublishCourse() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { course } = useSelector((state) => state.course)
  const [publish, setPublish] = useState(course?.status === COURSE_STATUS.PUBLISHED)
  const [saving, setSaving] = useState(false)

  const lectures = course.courseContent.reduce((n, s) => n + s.subSection.length, 0)
  const withNotes = course.courseContent.reduce(
    (n, s) => n + s.subSection.filter((l) => l.notes?.trim()).length,
    0
  )

  const checks = [
    ["Title, description & thumbnail", Boolean(course.courseName && course.thumbnail)],
    [`${course.courseContent.length} sections, ${lectures} lectures`, lectures > 0],
    [`${withNotes}/${lectures} lectures have notes (better AI tutor answers)`, withNotes > 0],
  ]

  const finish = async () => {
    const status = publish ? COURSE_STATUS.PUBLISHED : COURSE_STATUS.DRAFT
    if (status !== course.status) {
      const fd = new FormData()
      fd.append("courseId", course._id)
      fd.append("status", status)
      setSaving(true)
      const result = await editCourseDetails(fd)
      setSaving(false)
      if (!result) return
    }
    dispatch(resetCourseState())
    navigate("/dashboard/my-courses")
  }

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-5 p-6 sm:flex-row">
          <img src={course.thumbnail} alt="" className="aspect-video w-full rounded-xl object-cover sm:w-56" />
          <div>
            <h3 className="text-lg font-semibold">{course.courseName}</h3>
            <p className="mt-1 text-sm text-ink-400">
              {course.category?.name} · {course.level} · {formatPrice(course.price)}
            </p>
            <ul className="mt-4 space-y-2">
              {checks.map(([label, ok]) => (
                <li key={label} className="flex items-center gap-2 text-sm">
                  {ok ? <FiCheckCircle className="text-mint-400" /> : <FiCircle className="text-ink-500" />}
                  <span className={ok ? "text-ink-100" : "text-ink-400"}>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {[
          [false, "Save as draft", "Only you can see it. Publish whenever you're ready."],
          [true, "Publish now", "Visible in the catalog and open for enrollment."],
        ].map(([value, title, text]) => (
          <button
            key={title}
            type="button"
            onClick={() => setPublish(value)}
            className={cn(
              "rounded-2xl border p-5 text-left transition",
              publish === value ? "border-brand-400 bg-brand-500/10 shadow-glow" : "border-ink-700 bg-ink-850 hover:border-ink-500"
            )}
          >
            <p className="font-semibold text-white">{title}</p>
            <p className="mt-1 text-sm text-ink-400">{text}</p>
          </button>
        ))}
      </div>

      <div className="flex justify-between gap-3">
        <button onClick={() => dispatch(setStep(2))} className="btn-secondary">
          <FiArrowLeft /> Back
        </button>
        <button onClick={finish} disabled={saving} className="btn-primary">
          {saving ? <InlineSpinner /> : publish ? "Publish course" : "Save draft"}
        </button>
      </div>
    </div>
  )
}
