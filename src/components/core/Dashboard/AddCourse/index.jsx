import { useEffect } from "react"
import { useDispatch } from "react-redux"

import { resetCourseState } from "../../../../slices/courseSlice"
import { PageHeader } from "../../../ui"
import RenderSteps from "./RenderSteps"

export default function AddCourse() {
  const dispatch = useDispatch()

  // Always start a fresh wizard (old state used to leak in from Edit)
  useEffect(() => {
    dispatch(resetCourseState())
  }, [dispatch])

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Create a course" subtitle="Three steps: details, curriculum, publish." />
      <RenderSteps />
    </div>
  )
}
