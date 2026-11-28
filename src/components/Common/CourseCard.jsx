import { FiHeart, FiUsers } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link } from "react-router-dom"

import { toggleWishlist } from "../../services/operations/profileAPI"
import { ACCOUNT_TYPE } from "../../utils/constants"
import { avgRating, cn, formatPrice, RatingStars } from "../ui"

export function CourseCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-video rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-3 w-1/3" />
      </div>
    </div>
  )
}

export default function CourseCard({ course }) {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.profile)
  const rating = avgRating(course.ratingAndReviews)
  const reviews = course.ratingAndReviews?.length || 0
  const students = course.studentsEnroled?.length || 0
  const isStudent = user?.accountType === ACCOUNT_TYPE.STUDENT
  const wishlisted = user?.wishlist?.some((id) => (id?._id || id) === course._id)

  return (
    <Link
      to={`/courses/${course._id}`}
      className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-glow"
    >
      <div className="relative aspect-video overflow-hidden bg-ink-800">
        {course.thumbnail && (
          <img
            src={course.thumbnail}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent" />
        {course.category?.name && (
          <span className="chip absolute left-3 top-3 border-white/10 bg-ink-950/70 backdrop-blur">
            {course.category.name}
          </span>
        )}
        {isStudent && (
          <button
            type="button"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            onClick={(e) => {
              e.preventDefault()
              dispatch(toggleWishlist(course._id))
            }}
            className={cn(
              "absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-ink-950/70 backdrop-blur transition hover:scale-110",
              wishlisted ? "text-rose-400" : "text-white"
            )}
          >
            <FiHeart className={wishlisted ? "fill-current" : ""} />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-display text-base font-bold leading-snug text-white group-hover:text-brand-200">
          {course.courseName}
        </h3>
        {course.instructor && (
          <p className="text-xs text-ink-300">
            {course.instructor.firstName} {course.instructor.lastName}
          </p>
        )}
        <div className="flex items-center gap-2 text-xs text-ink-300">
          {reviews > 0 ? (
            <>
              <span className="font-semibold text-amber-400">{rating}</span>
              <RatingStars rating={rating} size={12} />
              <span>({reviews})</span>
            </>
          ) : (
            <span className="chip border-brand-500/30 bg-brand-500/10 text-brand-200">New</span>
          )}
          {students > 0 && (
            <span className="ml-auto inline-flex items-center gap-1">
              <FiUsers /> {students}
            </span>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-display text-lg font-bold text-white">
            {formatPrice(course.price)}
          </span>
          {course.level && <span className="text-xs text-ink-400">{course.level}</span>}
        </div>
      </div>
    </Link>
  )
}
