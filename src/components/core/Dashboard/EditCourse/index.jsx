import { useCallback, useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useParams } from "react-router-dom"

import { errorMessage } from "../../../../services/apiConnector"
import { getFullDetailsOfCourse } from "../../../../services/operations/courseDetailsAPI"
import { resetCourseState, setCourse, setEditCourse } from "../../../../slices/courseSlice"
import { ErrorState, PageHeader, PageLoader } from "../../../ui"
import RenderSteps from "../AddCourse/RenderSteps"

export default function EditCourse() {
  const dispatch = useDispatch()
  const { courseId } = useParams()
  const { course } = useSelector((state) => state.course)
  const [state, setState] = useState({ loading: true, error: null })

  const load = useCallback(async () => {
    setState({ loading: true, error: null })
    dispatch(resetCourseState())
    try {
      const result = await getFullDetailsOfCourse(courseId)
      dispatch(setCourse(result.courseDetails))
      dispatch(setEditCourse(true))
      setState({ loading: false, error: null })
    } catch (e) {
      setState({ loading: false, error: errorMessage(e, "Course not found") })
    }
  }, [courseId, dispatch])

  useEffect(() => {
    load()
    return () => dispatch(resetCourseState())
  }, [load, dispatch])

  if (state.loading) return <PageLoader label="Loading course…" />
  if (state.error || !course) return <ErrorState message={state.error} onRetry={load} />

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Edit course" subtitle={course.courseName} />
      <RenderSteps />
    </div>
  )
}
