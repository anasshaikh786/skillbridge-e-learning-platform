import { useCallback, useEffect, useState } from "react"
import { FiHeart } from "react-icons/fi"
import { useSelector } from "react-redux"
import { Link } from "react-router-dom"

import { errorMessage } from "../../../services/apiConnector"
import { fetchWishlist } from "../../../services/operations/profileAPI"
import CourseCard, { CourseCardSkeleton } from "../../Common/CourseCard"
import { EmptyState, ErrorState, PageHeader } from "../../ui"

export default function Wishlist() {
  const wishlistIds = useSelector((state) => state.profile.user?.wishlist)
  const [state, setState] = useState({ loading: true, courses: [], error: null })

  const load = useCallback(async () => {
    try {
      setState({ loading: false, courses: await fetchWishlist(), error: null })
    } catch (e) {
      setState({ loading: false, courses: [], error: errorMessage(e) })
    }
  }, [])

  // Re-fetch when hearts are toggled so removed courses disappear
  useEffect(() => {
    load()
  }, [load, wishlistIds?.length])

  return (
    <div>
      <PageHeader title="Wishlist" subtitle="Courses you've saved for later." />
      {state.loading ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <CourseCardSkeleton key={i} />)}
        </div>
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : state.courses.length === 0 ? (
        <EmptyState
          icon={FiHeart}
          title="No saved courses yet"
          description="Tap the heart on any course to save it here."
          action={<Link to="/catalog" className="btn-primary">Browse courses</Link>}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {state.courses.map((c) => <CourseCard key={c._id} course={c} />)}
        </div>
      )}
    </div>
  )
}
