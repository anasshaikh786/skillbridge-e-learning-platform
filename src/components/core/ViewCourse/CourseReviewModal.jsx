import { useState } from "react"
import { FiStar } from "react-icons/fi"
import { useSelector } from "react-redux"

import { createRating } from "../../../services/operations/courseDetailsAPI"
import { cn, InlineSpinner, Modal } from "../../ui"

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"]

export default function CourseReviewModal({ onClose }) {
  const { user } = useSelector((state) => state.profile)
  const { courseEntireData } = useSelector((state) => state.viewCourse)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [review, setReview] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const ok = await createRating({ courseId: courseEntireData._id, rating, review })
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <Modal open onClose={onClose} title="Rate this course">
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3">
          <img src={user?.image} alt="" className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-sm font-semibold text-white">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-ink-400">Posting publicly</p>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                className="p-1 text-3xl transition hover:scale-110"
              >
                <FiStar className={cn((hover || rating) >= n ? "fill-amber-400 text-amber-400" : "text-ink-500")} />
              </button>
            ))}
          </div>
          <p className="h-5 text-sm text-ink-300">{LABELS[hover || rating]}</p>
        </div>
        <div>
          <label htmlFor="review" className="label">Your review</label>
          <textarea
            id="review"
            rows={4}
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="What did you like? What could be better?"
            className="input"
          />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button disabled={!rating || !review.trim() || saving} className="btn-primary">
            {saving ? <InlineSpinner /> : "Submit review"}
          </button>
        </div>
      </form>
    </Modal>
  )
}
