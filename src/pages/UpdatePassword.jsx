import { useState } from "react"
import { FiArrowLeft } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate, useParams } from "react-router-dom"

import AuthLayout, { PasswordInput, PasswordStrength } from "../components/core/Auth/AuthLayout"
import { InlineSpinner } from "../components/ui"
import { resetPassword } from "../services/operations/authAPI"

export default function UpdatePassword() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { id: token } = useParams()
  const { loading } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ password: "", confirmPassword: "" })
  const [error, setError] = useState("")

  const onChange = (e) => {
    setError("")
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) return setError("Password must be at least 8 characters")
    if (form.password !== form.confirmPassword) return setError("Passwords don't match")
    const res = await dispatch(resetPassword(form.password, form.confirmPassword, token, navigate))
    if (!res.ok) setError(res.message)
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Make it at least 8 characters.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="label">New password</label>
          <PasswordInput id="password" name="password" value={form.password} onChange={onChange} autoComplete="new-password" />
          <PasswordStrength password={form.password} />
        </div>
        <div>
          <label htmlFor="confirmPassword" className="label">Confirm new password</label>
          <PasswordInput id="confirmPassword" name="confirmPassword" value={form.confirmPassword} onChange={onChange} autoComplete="new-password" />
        </div>
        {error && <p className="field-error">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <InlineSpinner /> : "Update password"}
        </button>
      </form>
      <Link to="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm text-ink-300 hover:text-white">
        <FiArrowLeft /> Back to login
      </Link>
    </AuthLayout>
  )
}
