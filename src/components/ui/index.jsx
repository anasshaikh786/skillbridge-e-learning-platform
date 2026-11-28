import { useEffect } from "react"
import { createPortal } from "react-dom"
import { FiAlertTriangle, FiRefreshCw, FiX } from "react-icons/fi"
import { Link } from "react-router-dom"

// ---------- Helpers ----------
export const formatPrice = (price) =>
  !price ? "Free" : `₹${Number(price).toLocaleString("en-IN")}`

export const avgRating = (reviews = []) => {
  if (!reviews?.length) return 0
  const total = reviews.reduce((acc, r) => acc + (r.rating || 0), 0)
  return Math.round((total / reviews.length) * 10) / 10
}

export const cn = (...classes) => classes.filter(Boolean).join(" ")

// ---------- Brand ----------
export function Logo({ className = "" }) {
  return (
    <Link to="/" className={cn("group flex items-center gap-2", className)}>
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-aqua-500 shadow-glow transition-transform group-hover:rotate-6">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 17c3-6 6-9 9-9s6 3 9 9" />
          <path d="M7 17v-3M12 17V8M17 17v-3" />
        </svg>
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight text-white">
        Skill<span className="gradient-text">Bridge</span>
      </span>
    </Link>
  )
}

// ---------- Loading ----------
export function Spinner({ className = "" }) {
  return <div className={cn("spinner", className)} role="status" aria-label="Loading" />
}

export function PageLoader({ label = "Loading..." }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-4 text-sm text-ink-300">
        <Spinner />
        {label}
      </div>
    </div>
  )
}

export function InlineSpinner({ className = "h-4 w-4" }) {
  return (
    <span
      className={cn(
        "inline-block animate-spin rounded-full border-2 border-white/30 border-t-white",
        className
      )}
    />
  )
}

// ---------- States ----------
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      {Icon && (
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/10 text-2xl text-brand-300">
          <Icon />
        </span>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="max-w-md text-sm text-ink-300">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/10 text-xl text-rose-400">
        <FiAlertTriangle />
      </span>
      <p className="max-w-md text-sm text-ink-200">{message || "Something went wrong."}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary btn-sm">
          <FiRefreshCw /> Try again
        </button>
      )}
    </div>
  )
}

// ---------- Rating ----------
export function RatingStars({ rating = 0, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - (i - 1)))
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
            <defs>
              <linearGradient id={`g${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="#FFC857" />
                <stop offset={`${fill * 100}%`} stopColor="#343D63" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#g${i}-${Math.round(fill * 100)})`}
              d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z"
            />
          </svg>
        )
      })}
    </span>
  )
}

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, size = "max-w-lg" }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === "Escape" && onClose?.()
    document.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-[1000] grid place-items-center overflow-y-auto bg-ink-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div role="dialog" aria-modal="true" className={cn("card w-full animate-fade-up bg-ink-850", size)}>
        {title && (
          <div className="flex items-center justify-between border-b border-ink-700 px-6 py-4">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button onClick={onClose} className="btn-ghost -mr-2 p-2" aria-label="Close">
              <FiX />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body
  )
}

export function ConfirmationModal({ modalData }) {
  if (!modalData) return null
  return (
    <Modal open onClose={modalData.btn2Handler} size="max-w-sm">
      <h3 className="text-xl font-semibold">{modalData.text1}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-300">{modalData.text2}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-secondary" onClick={modalData.btn2Handler}>
          {modalData.btn2Text}
        </button>
        <button
          className={modalData.danger ? "btn-danger" : "btn-primary"}
          onClick={modalData.btn1Handler}
        >
          {modalData.btn1Text}
        </button>
      </div>
    </Modal>
  )
}

// ---------- Layout ----------
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-300">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-3">{actions}</div>}
    </div>
  )
}

export function ProgressBar({ value = 0, className = "" }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-ink-700", className)}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-aqua-400 transition-all duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}
