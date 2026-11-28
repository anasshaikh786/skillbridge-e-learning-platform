import { useState } from "react"
import { FiCheckCircle, FiEye, FiEyeOff } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"

import { cn } from "../../ui"

const perks = [
  "Expert-led courses with real projects",
  "AI tutor that answers from your course",
  "Auto-generated practice quizzes",
  "Track progress across every lecture",
]

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div className="aurora pointer-events-none absolute inset-0" />
      <div className="container-x relative grid min-h-[calc(100vh-4rem)] items-center gap-12 py-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <span className="chip border-brand-500/30 bg-brand-500/10 text-brand-200">
            <HiSparkles /> AI-powered learning
          </span>
          <h2 className="mt-5 max-w-md text-4xl font-extrabold leading-tight">
            Build skills that <span className="gradient-text">compound</span>.
          </h2>
          <p className="mt-4 max-w-md text-ink-300">
            Join learners and instructors on SkillBridge, where every course comes with an AI
            study partner.
          </p>
          <ul className="mt-8 space-y-3">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-ink-200">
                <FiCheckCircle className="text-mint-400" /> {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="card mx-auto w-full max-w-md animate-fade-up bg-ink-900/80 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-ink-300">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}

export function PasswordInput({ id, value, onChange, placeholder, autoComplete, error, name }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={cn("input pr-11", error && "input-error")}
        required
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-400 hover:text-white"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  )
}

// Simple strength meter: length + character variety
export function PasswordStrength({ password }) {
  if (!password) return null
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  const level = Math.min(4, Math.max(1, score - (password.length < 8 ? 2 : 0)))
  const labels = ["", "Weak", "Fair", "Good", "Strong"]
  const colors = ["", "bg-rose-500", "bg-amber-500", "bg-aqua-500", "bg-mint-500"]
  return (
    <div className="mt-2 flex items-center gap-2">
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i <= level ? colors[level] : "bg-ink-700")} />
        ))}
      </div>
      <span className="text-xs text-ink-400">{labels[level]}</span>
    </div>
  )
}
