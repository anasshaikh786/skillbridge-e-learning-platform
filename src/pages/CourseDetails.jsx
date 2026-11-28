import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "react-hot-toast"
import {
  FiCheck,
  FiChevronDown,
  FiClock,
  FiGlobe,
  FiHeart,
  FiLayers,
  FiPlayCircle,
  FiShare2,
  FiUsers,
} from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import ReactMarkdown from "react-markdown"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate, useParams } from "react-router-dom"

import Footer from "../components/Common/Footer"
import {
  avgRating,
  cn,
  ConfirmationModal,
  ErrorState,
  formatPrice,
  PageLoader,
  RatingStars,
} from "../components/ui"
import { errorMessage } from "../services/apiConnector"
import { fetchCourseDetails } from "../services/operations/courseDetailsAPI"
import { toggleWishlist } from "../services/operations/profileAPI"
import { buyCourse } from "../services/operations/studentFeaturesAPI"
import { addToCart } from "../slices/cartSlice"
import { ACCOUNT_TYPE } from "../utils/constants"
import { formattedDate } from "../utils/dateFormatter"

const fmtDuration = (sec) => {
  const s = parseInt(sec) || 0
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

function Curriculum({ sections }) {
  const [open, setOpen] = useState(() => new Set(sections[0] ? [sections[0]._id] : []))
  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  const allOpen = open.size === sections.length

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button
          onClick={() => setOpen(allOpen ? new Set() : new Set(sections.map((s) => s._id)))}
          className="text-sm font-medium text-aqua-300 hover:underline"
        >
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-ink-700">
        {sections.map((section, i) => (
          <div key={section._id} className={cn(i > 0 && "border-t border-ink-700")}>
            <button
              onClick={() => toggle(section._id)}
              className="flex w-full items-center gap-3 bg-ink-850 px-5 py-4 text-left hover:bg-ink-800"
            >
              <FiChevronDown className={cn("text-ink-400 transition", open.has(section._id) && "rotate-180")} />
              <span className="flex-1 font-semibold text-white">{section.sectionName}</span>
              <span className="text-xs text-ink-400">{section.subSection.length} lectures</span>
            </button>
            {open.has(section._id) && (
              <ul className="divide-y divide-ink-800 bg-ink-900/50">
                {section.subSection.map((lec) => (
                  <li key={lec._id} className="flex items-start gap-3 px-5 py-3 text-sm">
                    <FiPlayCircle className="mt-0.5 shrink-0 text-ink-400" />
                    <div className="flex-1">
                      <p className="text-ink-100">{lec.title}</p>
                      {lec.description && <p className="mt-0.5 text-xs text-ink-400">{lec.description}</p>}
                    </div>
                    <span className="text-xs text-ink-400">{fmtDuration(lec.timeDuration)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function CourseDetails() {
  const { courseId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.profile)
  const { token } = useSelector((state) => state.auth)
  const { cart } = useSelector((state) => state.cart)
  const { paymentLoading } = useSelector((state) => state.course)
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const [modal, setModal] = useState(null)

  const load = useCallback(async () => {
    setState({ loading: true, data: null, error: null })
    try {
      setState({ loading: false, data: await fetchCourseDetails(courseId), error: null })
    } catch (e) {
      setState({ loading: false, data: null, error: errorMessage(e, "Course not found") })
    }
  }, [courseId])

  useEffect(() => {
    load()
  }, [load])

  const course = state.data?.courseDetails
  const lectures = useMemo(
    () => course?.courseContent?.reduce((n, s) => n + s.subSection.length, 0) || 0,
    [course]
  )

  if (state.loading) return <PageLoader label="Loading course…" />
  if (state.error) {
    return (
      <div className="container-x py-20">
        <ErrorState message={state.error} onRetry={load} />
      </div>
    )
  }

  const rating = avgRating(course.ratingAndReviews)
  const isOwner = user?._id === course.instructor?._id
  const isEnrolled = Boolean(user && course.studentsEnroled?.includes(user._id))
  const isInstructor = user?.accountType === ACCOUNT_TYPE.INSTRUCTOR
  const inCart = cart.some((c) => c._id === course._id)
  const wishlisted = user?.wishlist?.some((id) => (id?._id || id) === course._id)
  const firstLecture = course.courseContent?.[0]?.subSection?.[0]
  const playerUrl = firstLecture
    ? `/view-course/${course._id}/section/${course.courseContent[0]._id}/sub-section/${firstLecture._id}`
    : null

  const requireLogin = (action) =>
    setModal({
      text1: "Log in to continue",
      text2: `You need a student account to ${action}.`,
      btn1Text: "Log in",
      btn2Text: "Cancel",
      btn1Handler: () => navigate(`/login?redirect=/courses/${course._id}`),
      btn2Handler: () => setModal(null),
    })

  const handleBuy = () => {
    if (!token) return requireLogin("enroll")
    if (isInstructor) return toast.error("Instructors can't purchase courses. Use a student account.")
    buyCourse([course._id], user, navigate, dispatch)
  }

  const handleCart = () => {
    if (!token) return requireLogin("add courses to your cart")
    if (isInstructor) return toast.error("Instructors can't purchase courses.")
    if (inCart) return navigate("/dashboard/cart")
    dispatch(addToCart(course))
    toast.success("Added to cart")
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success("Link copied")
    } catch {
      toast.error("Could not copy link")
    }
  }

  const PurchaseCard = (
    <div className="card overflow-hidden bg-ink-900/95">
      <img src={course.thumbnail} alt="" className="aspect-video w-full object-cover" />
      <div className="space-y-4 p-6">
        <p className="font-display text-3xl font-extrabold text-white">{formatPrice(course.price)}</p>
        {isOwner ? (
          <Link to={`/dashboard/edit-course/${course._id}`} className="btn-primary w-full py-3">
            Edit your course
          </Link>
        ) : isEnrolled ? (
          <Link to={playerUrl || "/dashboard/enrolled-courses"} className="btn-primary w-full py-3">
            <FiPlayCircle /> Go to course
          </Link>
        ) : (
          <>
            <button onClick={handleBuy} disabled={paymentLoading} className="btn-primary w-full py-3">
              {course.price ? "Buy now" : "Enroll for free"}
            </button>
            {course.price > 0 && (
              <button onClick={handleCart} className="btn-secondary w-full">
                {inCart ? "Go to cart" : "Add to cart"}
              </button>
            )}
          </>
        )}
        <div className="flex gap-2">
          {user?.accountType === ACCOUNT_TYPE.STUDENT && !isEnrolled && (
            <button onClick={() => dispatch(toggleWishlist(course._id))} className="btn-ghost btn-sm flex-1">
              <FiHeart className={wishlisted ? "fill-rose-400 text-rose-400" : ""} />
              {wishlisted ? "Wishlisted" : "Wishlist"}
            </button>
          )}
          <button onClick={share} className="btn-ghost btn-sm flex-1">
            <FiShare2 /> Share
          </button>
        </div>
        <ul className="space-y-2 border-t border-ink-700 pt-4 text-sm text-ink-300">
          <li className="flex items-center gap-2"><FiClock /> {state.data.totalDuration} of video</li>
          <li className="flex items-center gap-2"><FiLayers /> {lectures} lectures</li>
          <li className="flex items-center gap-2"><HiSparkles className="text-brand-300" /> AI tutor & practice quizzes</li>
          <li className="flex items-center gap-2"><FiGlobe /> {course.language || "English"}</li>
        </ul>
      </div>
    </div>
  )

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-800 bg-ink-900">
        <div className="aurora pointer-events-none absolute inset-0 opacity-70" />
        <div className="container-x relative grid gap-10 py-12 lg:grid-cols-[1fr_380px]">
          <div className="animate-fade-up space-y-5">
            <p className="text-sm text-ink-400">
              <Link to="/catalog" className="hover:text-white">Catalog</Link>
              {course.category && <> / <span className="text-brand-300">{course.category.name}</span></>}
            </p>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{course.courseName}</h1>
            <p className="max-w-3xl text-lg leading-8 text-ink-300">{course.courseDescription}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-300">
              {course.ratingAndReviews?.length > 0 ? (
                <span className="flex items-center gap-2">
                  <span className="font-semibold text-amber-400">{rating}</span>
                  <RatingStars rating={rating} />
                  ({course.ratingAndReviews.length} reviews)
                </span>
              ) : (
                <span className="chip border-brand-500/30 bg-brand-500/10 text-brand-200">New course</span>
              )}
              <span className="flex items-center gap-1.5"><FiUsers /> {course.studentsEnroled?.length || 0} students</span>
              {course.level && <span className="chip">{course.level}</span>}
            </div>
            <p className="text-sm text-ink-300">
              Created by{" "}
              <span className="font-semibold text-white">
                {course.instructor?.firstName} {course.instructor?.lastName}
              </span>
              {course.createdAt && <> · Updated {formattedDate(course.updatedAt || course.createdAt)}</>}
            </p>
          </div>
          <div className="lg:hidden">{PurchaseCard}</div>
        </div>
      </section>

      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-12">
          <section className="card p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-bold">What you'll learn</h2>
            <div className="prose-sb [&_li::marker]:text-mint-400">
              <ReactMarkdown>{course.whatYouWillLearn || ""}</ReactMarkdown>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold">Course content</h2>
            <p className="mt-1 text-sm text-ink-400">
              {course.courseContent.length} sections · {lectures} lectures · {state.data.totalDuration} total
            </p>
            <div className="mt-4">
              {course.courseContent.length ? (
                <Curriculum sections={course.courseContent} />
              ) : (
                <p className="text-sm text-ink-400">Curriculum coming soon.</p>
              )}
            </div>
          </section>

          {course.instructions?.length > 0 && (
            <section>
              <h2 className="mb-4 text-2xl font-bold">Requirements</h2>
              <ul className="space-y-2">
                {course.instructions.map((ins, i) => (
                  <li key={i} className="flex gap-3 text-ink-200">
                    <FiCheck className="mt-1 shrink-0 text-mint-400" /> {ins}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-4 text-2xl font-bold">Your instructor</h2>
            <div className="card flex flex-col gap-4 p-6 sm:flex-row">
              <img
                src={
                  course.instructor?.image ||
                  `https://api.dicebear.com/7.x/initials/svg?backgroundColor=7262f5&seed=${course.instructor?.firstName} ${course.instructor?.lastName}`
                }
                alt=""
                className="h-16 w-16 rounded-2xl object-cover"
              />
              <div>
                <p className="text-lg font-semibold text-white">
                  {course.instructor?.firstName} {course.instructor?.lastName}
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-300">
                  {course.instructor?.additionalDetails?.about || "Instructor at SkillBridge."}
                </p>
              </div>
            </div>
          </section>

          {course.ratingAndReviews?.length > 0 && (
            <section>
              <h2 className="mb-4 text-2xl font-bold">Student reviews</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {course.ratingAndReviews.map((r) => (
                  <div key={r._id} className="card p-5">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          r.user?.image ||
                          `https://api.dicebear.com/7.x/initials/svg?backgroundColor=7262f5&seed=${r.user?.firstName}`
                        }
                        alt=""
                        className="h-9 w-9 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {r.user?.firstName} {r.user?.lastName}
                        </p>
                        <RatingStars rating={r.rating} size={12} />
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-ink-200">{r.review}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-24">{PurchaseCard}</div>
        </div>
      </div>

      <Footer />
      <ConfirmationModal modalData={modal} />
    </>
  )
}
