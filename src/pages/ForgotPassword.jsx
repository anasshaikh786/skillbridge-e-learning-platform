import { useState } from "react"
import { FiArrowLeft, FiMail } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link } from "react-router-dom"

import AuthLayout from "../components/core/Auth/AuthLayout"
import { InlineSpinner } from "../components/ui"
import { getPasswordResetToken } from "../services/operations/authAPI"

export default function ForgotPassword() {
  const dispatch = useDispatch()
  const { loading } = useSelector((state) => state.auth)
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")

  const onSubmit = async (e) => {
    e.preventDefault()
    setError("")
    const res = await dispatch(getPasswordResetToken(email.trim()))
    if (res.ok) setSent(true)
    else setError(res.message)
  }

  return (
    <AuthLayout
      title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={
        sent
          ? `If an account exists for ${email}, you'll get a reset link in a minute. It's valid for 1 hour.`
          : "Enter your account email and we'll send you a reset link."
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="grid place-items-center rounded-xl border border-ink-700 bg-ink-850 py-8 text-4xl text-brand-300">
            <FiMail />
          </div>
          <button onClick={onSubmit} disabled={loading} className="btn-secondary w-full">
            {loading ? <InlineSpinner /> : "Resend email"}
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input"
            />
          </div>
          {error && <p className="field-error">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? <InlineSpinner /> : "Send reset link"}
          </button>
        </form>
      )}
      <Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-white">
        <FiArrowLeft /> Back to login
      </Link>
    </AuthLayout>
  )
}
