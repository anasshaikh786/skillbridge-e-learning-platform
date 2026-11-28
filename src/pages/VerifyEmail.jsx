import { useEffect, useRef, useState } from "react"
import { toast } from "react-hot-toast"
import { FiArrowLeft, FiMail, FiRefreshCw } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link, Navigate, useNavigate } from "react-router-dom"

import AuthLayout from "../components/core/Auth/AuthLayout"
import OtpInput from "../components/core/Auth/OtpInput"
import { InlineSpinner } from "../components/ui"
import { sendOtp, signUp } from "../services/operations/authAPI"
import { setSignupData } from "../slices/authSlice"

const secondsLeft = (from, total) =>
  Math.max(0, Math.ceil(total - (Date.now() - (from || 0)) / 1000))

export default function VerifyEmail() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { signupData, loading } = useSelector((state) => state.auth)
  const [otp, setOtp] = useState("")
  const [error, setError] = useState("")
  const [, tick] = useState(0)
  const submittedFor = useRef("")

  // Re-render every second for the countdowns
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const verify = async (code) => {
    if (code.length !== 6 || loading) return
    submittedFor.current = code
    setError("")
    // eslint-disable-next-line no-unused-vars
    const { otpSentAt, resendAfter, expiresIn, ...payload } = signupData
    const res = await dispatch(signUp(payload, code, navigate))
    if (!res.ok) {
      setError(res.message)
      if (res.code === "OTP_EXPIRED" || res.code === "OTP_LOCKED") setOtp("")
    }
  }

  // Auto-submit once all 6 digits are entered (once per distinct code)
  useEffect(() => {
    if (otp.length === 6 && submittedFor.current !== otp) verify(otp)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp])

  if (!signupData?.email) return <Navigate to="/signup" replace />

  const resendIn = secondsLeft(signupData.otpSentAt, signupData.resendAfter || 45)
  const expiresIn = secondsLeft(signupData.otpSentAt, signupData.expiresIn || 600)

  const resend = async () => {
    setError("")
    setOtp("")
    submittedFor.current = ""
    const res = await dispatch(sendOtp(signupData.email))
    if (res.ok) {
      dispatch(setSignupData({ ...signupData, otpSentAt: Date.now(), resendAfter: res.resendAfter, expiresIn: res.expiresIn }))
      toast.success("New code sent")
    } else {
      setError(res.message)
    }
  }

  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

  return (
    <AuthLayout title="Check your email">
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-ink-700 bg-ink-850 p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300">
          <FiMail />
        </span>
        <p className="text-sm leading-6 text-ink-300">
          We sent a 6-digit code to <span className="font-semibold text-white">{signupData.email}</span>.
          It can take a minute to arrive, so check your spam folder too.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          verify(otp)
        }}
        className="space-y-5"
      >
        <OtpInput value={otp} onChange={(v) => { setError(""); setOtp(v) }} error={Boolean(error)} disabled={loading} />
        <div className="flex min-h-[20px] items-center justify-between text-xs">
          {error ? (
            <span className="text-rose-400">{error}</span>
          ) : expiresIn > 0 ? (
            <span className="text-ink-400">Code expires in {mmss(expiresIn)}</span>
          ) : (
            <span className="text-amber-400">Code expired, so request a new one.</span>
          )}
        </div>
        <button type="submit" disabled={otp.length !== 6 || loading} className="btn-primary w-full py-3">
          {loading ? <><InlineSpinner /> Verifying…</> : "Verify & create account"}
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between text-sm">
        <Link to="/signup" className="inline-flex items-center gap-1.5 text-ink-300 hover:text-white">
          <FiArrowLeft /> Change email
        </Link>
        <button
          type="button"
          onClick={resend}
          disabled={resendIn > 0 || loading}
          className="inline-flex items-center gap-1.5 font-medium text-aqua-300 hover:underline disabled:cursor-not-allowed disabled:text-ink-500 disabled:no-underline"
        >
          <FiRefreshCw /> {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
        </button>
      </div>
    </AuthLayout>
  )
}
