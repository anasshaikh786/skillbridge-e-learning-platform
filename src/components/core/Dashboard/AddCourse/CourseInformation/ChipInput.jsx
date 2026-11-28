import { useState } from "react"
import { FiPlus, FiX } from "react-icons/fi"

import { cn } from "../../../../ui"

/**
 * Tag input (chips) and list input share this component.
 * mode="chips": Enter or comma adds a tag.   mode="list": Enter adds a line item.
 */
export default function ChipInput({ label, values, onChange, placeholder, mode = "chips", error, max = 12 }) {
  const [input, setInput] = useState("")

  const add = () => {
    const v = input.trim().replace(/,$/, "")
    if (!v || values.includes(v) || values.length >= max) return setInput("")
    onChange([...values, v])
    setInput("")
  }

  const onKeyDown = (e) => {
    if (e.key === "Enter" || (mode === "chips" && e.key === ",")) {
      e.preventDefault()
      add()
    } else if (e.key === "Backspace" && !input && values.length && mode === "chips") {
      onChange(values.slice(0, -1))
    }
  }

  const remove = (i) => onChange(values.filter((_, idx) => idx !== i))

  return (
    <div>
      {label && <p className="label">{label}</p>}
      {mode === "chips" ? (
        <div className={cn("input flex flex-wrap items-center gap-2 py-2", error && "input-error")}>
          {values.map((v, i) => (
            <span key={v} className="chip border-brand-500/30 bg-brand-500/15 text-brand-100">
              {v}
              <button type="button" onClick={() => remove(i)} aria-label={`Remove ${v}`} className="hover:text-white">
                <FiX size={12} />
              </button>
            </span>
          ))}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={add}
            placeholder={values.length ? "" : placeholder}
            className="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm text-white placeholder:text-ink-400 focus:outline-none"
          />
        </div>
      ) : (
        <div className="space-y-2">
          {values.length > 0 && (
            <ul className="space-y-1.5">
              {values.map((v, i) => (
                <li key={`${v}-${i}`} className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-100">
                  <span className="flex-1">{v}</span>
                  <button type="button" onClick={() => remove(i)} className="text-ink-400 hover:text-rose-300" aria-label="Remove">
                    <FiX />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              className={cn("input", error && "input-error")}
            />
            <button type="button" onClick={add} className="btn-secondary shrink-0">
              <FiPlus /> Add
            </button>
          </div>
        </div>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}
