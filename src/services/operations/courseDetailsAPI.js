import { toast } from "react-hot-toast"

import { apiConnector, errorMessage } from "../apiConnector"
import { catalogData, courseEndpoints } from "../apis"

const {
  COURSE_DETAILS_API,
  COURSE_CATEGORIES_API,
  GET_ALL_COURSE_API,
  CREATE_COURSE_API,
  EDIT_COURSE_API,
  CREATE_SECTION_API,
  CREATE_SUBSECTION_API,
  UPDATE_SECTION_API,
  UPDATE_SUBSECTION_API,
  DELETE_SECTION_API,
  DELETE_SUBSECTION_API,
  GET_ALL_INSTRUCTOR_COURSES_API,
  DELETE_COURSE_API,
  GET_FULL_COURSE_DETAILS_AUTHENTICATED,
  CREATE_RATING_API,
  LECTURE_COMPLETION_API,
} = courseEndpoints

// ---------- Reads: throw on failure so pages can render error + retry ----------

export async function getAllCourses(params = {}) {
  const { data } = await apiConnector("GET", GET_ALL_COURSE_API, null, null, params)
  if (!data.success) throw new Error(data.message)
  return data.data
}

export async function fetchCourseCategories() {
  const { data } = await apiConnector("GET", COURSE_CATEGORIES_API)
  if (!data.success) throw new Error(data.message)
  return data.data
}

export async function getCatalogPageData(categoryId) {
  const { data } = await apiConnector("POST", catalogData.CATALOGPAGEDATA_API, {
    categoryId,
  })
  if (!data.success) throw new Error(data.message)
  return data.data
}

export async function fetchCourseDetails(courseId) {
  const { data } = await apiConnector("POST", COURSE_DETAILS_API, { courseId })
  if (!data.success) throw new Error(data.message)
  return data.data
}

export async function getFullDetailsOfCourse(courseId) {
  const { data } = await apiConnector("POST", GET_FULL_COURSE_DETAILS_AUTHENTICATED, {
    courseId,
  })
  if (!data.success) throw new Error(data.message)
  return data.data
}

export async function fetchInstructorCourses() {
  const { data } = await apiConnector("GET", GET_ALL_INSTRUCTOR_COURSES_API)
  if (!data.success) throw new Error(data.message)
  return data.data
}

// ---------- Mutations: toast + return data (or null on failure) ----------

const mutate = async (method, url, body, { loading, success, failure }) => {
  const toastId = loading ? toast.loading(loading) : undefined
  try {
    const { data } = await apiConnector(method, url, body)
    if (!data.success) throw new Error(data.message)
    if (success) toast.success(success, { id: toastId })
    else if (toastId) toast.dismiss(toastId)
    return data.data ?? true
  } catch (error) {
    toast.error(errorMessage(error, failure), { id: toastId })
    return null
  }
}

export const addCourseDetails = (formData) =>
  mutate("POST", CREATE_COURSE_API, formData, {
    loading: "Creating course...",
    success: "Course draft created",
    failure: "Could not create course",
  })

export const editCourseDetails = (formData) =>
  mutate("POST", EDIT_COURSE_API, formData, {
    loading: "Saving...",
    success: "Course saved",
    failure: "Could not update course",
  })

export const createSection = (body) =>
  mutate("POST", CREATE_SECTION_API, body, {
    success: "Section added",
    failure: "Could not add section",
  })

export const updateSection = (body) =>
  mutate("POST", UPDATE_SECTION_API, body, {
    success: "Section renamed",
    failure: "Could not update section",
  })

export const deleteSection = (body) =>
  mutate("POST", DELETE_SECTION_API, body, {
    success: "Section deleted",
    failure: "Could not delete section",
  })

export const createSubSection = (formData) =>
  mutate("POST", CREATE_SUBSECTION_API, formData, {
    loading: "Uploading lecture... large videos can take a minute",
    success: "Lecture added",
    failure: "Could not add lecture",
  })

export const updateSubSection = (formData) =>
  mutate("POST", UPDATE_SUBSECTION_API, formData, {
    loading: "Saving lecture...",
    success: "Lecture updated",
    failure: "Could not update lecture",
  })

export const deleteSubSection = (body) =>
  mutate("POST", DELETE_SUBSECTION_API, body, {
    success: "Lecture deleted",
    failure: "Could not delete lecture",
  })

export const deleteCourse = (body) =>
  mutate("DELETE", DELETE_COURSE_API, body, {
    loading: "Deleting course...",
    success: "Course deleted",
    failure: "Could not delete course",
  })

export const createRating = (body) =>
  mutate("POST", CREATE_RATING_API, body, {
    success: "Thanks for your review!",
    failure: "Could not submit review",
  })

export async function markLectureAsComplete(body) {
  try {
    const { data } = await apiConnector("POST", LECTURE_COMPLETION_API, body)
    if (!data.success) throw new Error(data.message)
    toast.success("Lecture completed")
    return data.completedVideos
  } catch (error) {
    toast.error(errorMessage(error, "Could not update progress"))
    return null
  }
}
