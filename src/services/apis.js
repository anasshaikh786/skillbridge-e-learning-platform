// Create React App only exposes env vars prefixed with REACT_APP_.
// (The old .env used VITE_APP_BASE_URL, which CRA silently ignores.)
// Fallback when REACT_APP_BASE_URL isn't set: local API in development,
// the Render deployment everywhere else.
const PRODUCTION_API_URL = "https://skillbridge-e-learning-platform.onrender.com/api/v1"
const isLocalhost =
  typeof window !== "undefined" &&
  /^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(window.location.hostname)
const DEFAULT_API_URL = isLocalhost ? "http://localhost:4000/api/v1" : PRODUCTION_API_URL

// An old Render service that no longer exists; some Vercel projects still
// have it in REACT_APP_BASE_URL, so treat it as unset.
const DEAD_API_HOSTS = ["skillbridge-api.onrender.com"]

const normalizeBaseUrl = (url) => {
  if (!url || !/^https?:\/\//i.test(url)) return DEFAULT_API_URL
  if (DEAD_API_HOSTS.some((host) => url.includes(host))) return DEFAULT_API_URL
  const trimmed = url.replace(/\/$/, "")
  return trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`
}

export const BASE_URL = normalizeBaseUrl(process.env.REACT_APP_BASE_URL)

export const endpoints = {
  SENDOTP_API: BASE_URL + "/auth/sendotp",
  SIGNUP_API: BASE_URL + "/auth/signup",
  LOGIN_API: BASE_URL + "/auth/login",
  RESETPASSTOKEN_API: BASE_URL + "/auth/reset-password-token",
  RESETPASSWORD_API: BASE_URL + "/auth/reset-password",
}

export const profileEndpoints = {
  GET_USER_DETAILS_API: BASE_URL + "/profile/getUserDetails",
  GET_USER_ENROLLED_COURSES_API: BASE_URL + "/profile/getEnrolledCourses",
  GET_INSTRUCTOR_DATA_API: BASE_URL + "/profile/instructorDashboard",
  GET_WISHLIST_API: BASE_URL + "/profile/wishlist",
  TOGGLE_WISHLIST_API: BASE_URL + "/profile/wishlist/toggle",
}

export const studentEndpoints = {
  COURSE_PAYMENT_API: BASE_URL + "/payment/capturePayment",
  COURSE_VERIFY_API: BASE_URL + "/payment/verifyPayment",
  SEND_PAYMENT_SUCCESS_EMAIL_API: BASE_URL + "/payment/sendPaymentSuccessEmail",
}

export const courseEndpoints = {
  GET_ALL_COURSE_API: BASE_URL + "/course/getAllCourses",
  COURSE_DETAILS_API: BASE_URL + "/course/getCourseDetails",
  EDIT_COURSE_API: BASE_URL + "/course/editCourse",
  COURSE_CATEGORIES_API: BASE_URL + "/course/showAllCategories",
  CREATE_COURSE_API: BASE_URL + "/course/createCourse",
  CREATE_SECTION_API: BASE_URL + "/course/addSection",
  CREATE_SUBSECTION_API: BASE_URL + "/course/addSubSection",
  UPDATE_SECTION_API: BASE_URL + "/course/updateSection",
  UPDATE_SUBSECTION_API: BASE_URL + "/course/updateSubSection",
  GET_ALL_INSTRUCTOR_COURSES_API: BASE_URL + "/course/getInstructorCourses",
  DELETE_SECTION_API: BASE_URL + "/course/deleteSection",
  DELETE_SUBSECTION_API: BASE_URL + "/course/deleteSubSection",
  DELETE_COURSE_API: BASE_URL + "/course/deleteCourse",
  GET_FULL_COURSE_DETAILS_AUTHENTICATED:
    BASE_URL + "/course/getFullCourseDetails",
  LECTURE_COMPLETION_API: BASE_URL + "/course/updateCourseProgress",
  CREATE_RATING_API: BASE_URL + "/course/createRating",
}

export const ratingsEndpoints = {
  REVIEWS_DETAILS_API: BASE_URL + "/course/getReviews",
}

export const categories = {
  CATEGORIES_API: BASE_URL + "/course/showAllCategories",
}

export const catalogData = {
  CATALOGPAGEDATA_API: BASE_URL + "/course/getCategoryPageDetails",
}

export const contactusEndpoint = {
  CONTACT_US_API: BASE_URL + "/reach/contact",
}

export const settingsEndpoints = {
  UPDATE_DISPLAY_PICTURE_API: BASE_URL + "/profile/updateDisplayPicture",
  UPDATE_PROFILE_API: BASE_URL + "/profile/updateProfile",
  CHANGE_PASSWORD_API: BASE_URL + "/auth/changepassword",
  DELETE_PROFILE_API: BASE_URL + "/profile/deleteProfile",
}

export const aiEndpoints = {
  STATUS_API: BASE_URL + "/ai/status",
  TUTOR_API: (courseId) => `${BASE_URL}/ai/tutor/${courseId}`,
  ADVISOR_API: BASE_URL + "/ai/advisor",
  QUIZ_API: (courseId) => `${BASE_URL}/ai/quiz/${courseId}`,
  COURSE_ASSIST_API: BASE_URL + "/ai/course-assist",
}
