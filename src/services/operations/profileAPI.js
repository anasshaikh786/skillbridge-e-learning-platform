import { toast } from "react-hot-toast"

import { setLoading, setUser, setWishlist } from "../../slices/profileSlice"
import { apiConnector, errorMessage } from "../apiConnector"
import { profileEndpoints } from "../apis"

const {
  GET_USER_DETAILS_API,
  GET_USER_ENROLLED_COURSES_API,
  GET_INSTRUCTOR_DATA_API,
  GET_WISHLIST_API,
  TOGGLE_WISHLIST_API,
} = profileEndpoints

// Refresh the cached user silently on app load (401s are handled globally)
export function getUserDetails() {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const { data } = await apiConnector("GET", GET_USER_DETAILS_API)
      if (data.success) dispatch(setUser(data.data))
    } catch (error) {
      // Network errors keep the cached user; auth errors trigger logout via interceptor
    } finally {
      dispatch(setLoading(false))
    }
  }
}

export async function getUserEnrolledCourses() {
  const { data } = await apiConnector("GET", GET_USER_ENROLLED_COURSES_API)
  if (!data.success) throw new Error(data.message)
  return data.data
}

export async function getInstructorData() {
  const { data } = await apiConnector("GET", GET_INSTRUCTOR_DATA_API)
  return data?.courses || []
}

export async function fetchWishlist() {
  const { data } = await apiConnector("GET", GET_WISHLIST_API)
  return data?.data || []
}

export function toggleWishlist(courseId) {
  return async (dispatch) => {
    try {
      const { data } = await apiConnector("POST", TOGGLE_WISHLIST_API, { courseId })
      dispatch(setWishlist(data.wishlist))
      toast.success(data.message)
      return data.wishlisted
    } catch (error) {
      toast.error(errorMessage(error, "Could not update wishlist"))
      return null
    }
  }
}
