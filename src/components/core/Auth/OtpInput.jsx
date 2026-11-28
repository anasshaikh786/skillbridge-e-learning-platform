import { useEffect, useRef } from "react"

import { cn } from "../../ui"

/**
 * 6-box OTP input: auto-advance, backspace to previous box, arrow keys,
 * paste-to-fill (from email), and mobile SMS autofill via autocomplete=one-time-code.
 */
export default function OtpInput({ value, onChange, length = 6, error, disabled, autoFocus = true }) {
  const refs = useRef([])
  const digits = Array.from({ length }, (_, i) => value[i] || "")

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus()
  }, [autoFocus])

  const focus = (i) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()

  const setAt = (index, chars) => {
    const next = [...digits]
    chars.split("").forEach((c, k) => {
      if (index + k < length) next[index + k] = c
    })
    onChange(next.join("").slice(0, length))
    focus(index + chars.length)
  }

  const handleChange = (i, e) => {
    const chars = e.target.value.replace(/\D/g, "")
    if (!chars) return
    setAt(i, chars)
  }

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault()
      const next = [...digits]
      if (next[i]) {
        next[i] = ""
        onChange(next.join(""))
      } else if (i > 0) {
        next[i - 1] = ""
        onChange(next.join(""))
        focus(i - 1)
      }
    } else if (e.key === "ArrowLeft") focus(i - 1)
    else if (e.key === "ArrowRight") focus(i + 1)
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const chars = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length)
    if (chars) {
      onChange(chars)
      focus(chars.length)
    }
  }

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d}
          disabled={disabled}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Digit ${i + 1}`}
          className={cn(
            "aspect-square w-full max-w-[56px] rounded-xl border bg-ink-900 text-center font-mono text-2xl font-semibold text-white transition focus:outline-none focus:ring-4",
            error
              ? "border-rose-500/70 focus:ring-rose-500/15"
              : d
                ? "border-brand-400/70 focus:border-brand-400 focus:ring-brand-500/20"
                : "border-ink-600 focus:border-brand-400 focus:ring-brand-500/20"
          )}
        />
      ))}
    </div>
  )
}
