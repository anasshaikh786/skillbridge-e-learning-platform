import { useState } from "react"
import { FiBookOpen, FiEdit3 } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

import AuthLayout, { PasswordInput, PasswordStrength } from "../components/core/Auth/AuthLayout"
import { cn, InlineSpinner } from "../components/ui"
import { sendOtp } from "../services/operations/authAPI"
import { setSignupData } from "../slices/authSlice"
import { ACCOUNT_TYPE } from "../utils/constants"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function Signup() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading, signupData } = useSelector((state) => state.auth)

  const [accountType, setAccountType] = useState(
    params.get("role") === "instructor" ? ACCOUNT_TYPE.INSTRUCTOR : signupData?.accountType || ACCOUNT_TYPE.STUDENT
  )
  const [form, setForm] = useState({
    firstName: signupData?.firstName || "",
    lastName: signupData?.lastName || "",
    email: signupData?.email || "",
    password: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState({})

  const onChange = (e) => {
    setErrors((er) => ({ ...er, [e.target.name]: undefined, form: undefined }))
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const validate = () => {
    const er = {}
    if (!form.firstName.trim()) er.firstName = "Required"
    if (!form.lastName.trim()) er.lastName = "Required"
    if (!EMAIL_RE.test(form.email.trim())) er.email = "Enter a valid email"
    if (form.password.length < 8) er.password = "At least 8 characters"
    if (form.password !== form.confirmPassword) er.confirmPassword = "Passwords don't match"
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    const data = { ...form, email: form.email.trim().toLowerCase(), accountType }
    const res = await dispatch(sendOtp(data.email))
    if (res.ok) {
      dispatch(setSignupData({ ...data, otpSentAt: Date.now(), resendAfter: res.resendAfter, expiresIn: res.expiresIn }))
      navigate("/verify-email")
    } else if (res.retryAfter && signupData?.email === data.email) {
      // A code was already sent recently for this email - continue to verify
      dispatch(setSignupData({ ...signupData, ...data }))
      navigate("/verify-email")
    } else {
      setErrors({ form: res.message })
    }
  }

  const roles = [
    { type: ACCOUNT_TYPE.STUDENT, label: "Learn", desc: "I'm a student", Icon: FiBookOpen },
    { type: ACCOUNT_TYPE.INSTRUCTOR, label: "Teach", desc: "I'm an instructor", Icon: FiEdit3 },
  ]

  return (
    <AuthLayout title="Create your account" subtitle="Free forever. Verify your email in one step.">
      <div className="mb-5 grid grid-cols-2 gap-2">
        {roles.map(({ type, label, desc, Icon }) => (
          <button
            key={type}
            type="button"
            onClick={() => setAccountType(type)}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-3 text-left transition",
              accountType === type
                ? "border-brand-400 bg-brand-500/10 shadow-glow"
                : "border-ink-700 bg-ink-850 hover:border-ink-500"
            )}
          >
            <Icon className={accountType === type ? "text-brand-300" : "text-ink-400"} />
            <span>
              <span className="block text-sm font-semibold text-white">{label}</span>
              <span className="block text-xs text-ink-400">{desc}</span>
            </span>
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          {["firstName", "lastName"].map((name) => (
            <div key={name}>
              <label htmlFor={name} className="label">{name === "firstName" ? "First name" : "Last name"}</label>
              <input
                id={name}
                name={name}
                value={form[name]}
                onChange={onChange}
                autoComplete={name === "firstName" ? "given-name" : "family-name"}
                className={cn("input", errors[name] && "input-error")}
              />
              {errors[name] && <p className="field-error">{errors[name]}</p>}
            </div>
          ))}
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={onChange}
            autoComplete="email"
            placeholder="you@example.com"
            className={cn("input", errors.email && "input-error")}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <PasswordInput
            id="password"
            name="password"
            value={form.password}
            onChange={onChange}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={errors.password}
          />
          <PasswordStrength password={form.password} />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <div>
          <label htmlFor="confirmPassword" className="label">Confirm password</label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={onChange}
            autoComplete="new-password"
            error={errors.confirmPassword}
          />
          {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
        </div>
        {errors.form && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {errors.form}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? (
            <>
              <InlineSpinner /> Sending code…
            </>
          ) : (
            "Continue"
          )}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-300">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand-300 hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
