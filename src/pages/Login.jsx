import { useEffect, useState } from "react"
import { toast } from "react-hot-toast"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

import AuthLayout, { PasswordInput } from "../components/core/Auth/AuthLayout"
import { InlineSpinner } from "../components/ui"
import { login } from "../services/operations/authAPI"

export default function Login() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { loading } = useSelector((state) => state.auth)
  const [form, setForm] = useState({ email: "", password: "" })
  const [error, setError] = useState("")

  useEffect(() => {
    if (params.get("expired")) toast.error("Your session expired. Please log in again.")
  }, [params])

  const onChange = (e) => {
    setError("")
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    const redirect = params.get("redirect")
    const res = await dispatch(
      login(form.email, form.password, navigate, redirect && redirect.startsWith("/") ? redirect : null)
    )
    if (!res.ok) setError(res.message)
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue learning.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={onChange}
            placeholder="you@example.com"
            className="input"
            required
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs text-aqua-300 hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            value={form.password}
            onChange={onChange}
            placeholder="Your password"
            autoComplete="current-password"
            error={Boolean(error)}
          />
        </div>
        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <InlineSpinner /> : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-300">
        New to SkillBridge?{" "}
        <Link to="/signup" className="font-semibold text-brand-300 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  )
}
