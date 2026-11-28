import { useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Navigate, Route, Routes, useLocation } from "react-router-dom"

import "./App.css"

import Navbar from "./components/Common/Navbar"
import AdvisorWidget from "./components/core/AI/AdvisorWidget"
import {
  homeFor,
  OpenRoute,
  PrivateRoute,
  RoleRoute,
} from "./components/core/Auth/RouteGuards"
import AddCourse from "./components/core/Dashboard/AddCourse"
import Cart from "./components/core/Dashboard/Cart"
import EditCourse from "./components/core/Dashboard/EditCourse"
import EnrolledCourses from "./components/core/Dashboard/EnrolledCourses"
import Instructor from "./components/core/Dashboard/Instructor"
import MyCourses from "./components/core/Dashboard/MyCourses"
import MyProfile from "./components/core/Dashboard/MyProfile"
import Settings from "./components/core/Dashboard/Settings"
import Wishlist from "./components/core/Dashboard/Wishlist"
import VideoDetails from "./components/core/ViewCourse/VideoDetails"
import About from "./pages/About"
import Catalog from "./pages/Catalog"
import Contact from "./pages/Contact"
import CourseDetails from "./pages/CourseDetails"
import Dashboard from "./pages/Dashboard"
import Error from "./pages/Error"
import ForgotPassword from "./pages/ForgotPassword"
import Home from "./pages/Home"
import Login from "./pages/Login"
import Signup from "./pages/Signup"
import UpdatePassword from "./pages/UpdatePassword"
import VerifyEmail from "./pages/VerifyEmail"
import ViewCourse from "./pages/ViewCourse"
import { getUserDetails } from "./services/operations/profileAPI"
import { ACCOUNT_TYPE } from "./utils/constants"

const { STUDENT, INSTRUCTOR } = ACCOUNT_TYPE

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function DashboardHome() {
  const { user } = useSelector((state) => state.profile)
  return <Navigate to={homeFor(user)} replace />
}

export default function App() {
  const dispatch = useDispatch()
  const { token } = useSelector((state) => state.auth)
  const location = useLocation()
  const inPlayer = location.pathname.startsWith("/view-course")

  // Refresh the cached profile once per session
  useEffect(() => {
    if (token) dispatch(getUserDetails())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const student = (el) => <RoleRoute role={STUDENT}>{el}</RoleRoute>
  const instructor = (el) => <RoleRoute role={INSTRUCTOR}>{el}</RoleRoute>

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      {!inPlayer && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/catalog/:catalogName" element={<Catalog />} />
          <Route path="/courses/:courseId" element={<CourseDetails />} />

          <Route path="/login" element={<OpenRoute><Login /></OpenRoute>} />
          <Route path="/signup" element={<OpenRoute><Signup /></OpenRoute>} />
          <Route path="/verify-email" element={<OpenRoute><VerifyEmail /></OpenRoute>} />
          <Route path="/forgot-password" element={<OpenRoute><ForgotPassword /></OpenRoute>} />
          <Route path="/update-password/:id" element={<OpenRoute><UpdatePassword /></OpenRoute>} />

          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>}>
            <Route index element={<DashboardHome />} />
            <Route path="my-profile" element={<MyProfile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="enrolled-courses" element={student(<EnrolledCourses />)} />
            <Route path="cart" element={student(<Cart />)} />
            <Route path="wishlist" element={student(<Wishlist />)} />
            <Route path="instructor" element={instructor(<Instructor />)} />
            <Route path="my-courses" element={instructor(<MyCourses />)} />
            <Route path="add-course" element={instructor(<AddCourse />)} />
            <Route path="edit-course/:courseId" element={instructor(<EditCourse />)} />
          </Route>

          <Route path="/view-course/:courseId" element={<PrivateRoute><ViewCourse /></PrivateRoute>}>
            <Route path="section/:sectionId/sub-section/:subSectionId" element={<VideoDetails />} />
          </Route>

          <Route path="*" element={<Error />} />
        </Routes>
      </main>
      {!inPlayer && <AdvisorWidget />}
    </div>
  )
}
