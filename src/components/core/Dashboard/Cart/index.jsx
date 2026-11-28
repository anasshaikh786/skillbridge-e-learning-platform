import { FiShoppingCart, FiTrash2 } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate } from "react-router-dom"

import { buyCourse } from "../../../../services/operations/studentFeaturesAPI"
import { removeFromCart } from "../../../../slices/cartSlice"
import { avgRating, EmptyState, formatPrice, PageHeader, RatingStars } from "../../../ui"

export default function Cart() {
  const { cart, total, totalItems } = useSelector((state) => state.cart)
  const { user } = useSelector((state) => state.profile)
  const { paymentLoading } = useSelector((state) => state.course)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  return (
    <div>
      <PageHeader title="Cart" subtitle={`${totalItems} course${totalItems === 1 ? "" : "s"} in your cart`} />
      {totalItems === 0 ? (
        <EmptyState
          icon={FiShoppingCart}
          title="Your cart is empty"
          description="Courses you add to your cart will show up here."
          action={<Link to="/catalog" className="btn-primary">Browse courses</Link>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <ul className="space-y-3">
            {cart.map((course) => {
              const rating = avgRating(course.ratingAndReviews)
              return (
                <li key={course._id} className="card flex gap-4 p-3">
                  <Link to={`/courses/${course._id}`} className="shrink-0">
                    <img src={course.thumbnail} alt="" className="h-20 w-32 rounded-xl object-cover" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/courses/${course._id}`} className="line-clamp-2 text-sm font-semibold text-white hover:text-brand-200">
                      {course.courseName}
                    </Link>
                    {course.instructor?.firstName && (
                      <p className="mt-1 text-xs text-ink-400">
                        {course.instructor.firstName} {course.instructor.lastName}
                      </p>
                    )}
                    {rating > 0 && (
                      <div className="mt-1 flex items-center gap-1 text-xs">
                        <span className="text-amber-400">{rating}</span>
                        <RatingStars rating={rating} size={11} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <span className="font-display font-bold text-white">{formatPrice(course.price)}</span>
                    <button
                      onClick={() => dispatch(removeFromCart(course._id))}
                      className="btn-ghost btn-sm text-rose-300"
                      aria-label="Remove from cart"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="card h-fit space-y-4 p-6 lg:sticky lg:top-24">
            <p className="text-sm text-ink-400">Total</p>
            <p className="font-display text-3xl font-extrabold text-white">{formatPrice(total)}</p>
            <button
              disabled={paymentLoading}
              onClick={() => buyCourse(cart.map((c) => c._id), user, navigate, dispatch)}
              className="btn-primary w-full py-3"
            >
              Checkout
            </button>
            <p className="text-center text-xs text-ink-500">Secure payment via Razorpay</p>
          </div>
        </div>
      )}
    </div>
  )
}
