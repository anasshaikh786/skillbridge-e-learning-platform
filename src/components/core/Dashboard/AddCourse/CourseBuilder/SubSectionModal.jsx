import { useState } from "react"
import { HiSparkles } from "react-icons/hi2"
import { useDispatch } from "react-redux"

import { createSubSection, updateSubSection } from "../../../../../services/operations/courseDetailsAPI"
import { setCourse } from "../../../../../slices/courseSlice"
import { cn, InlineSpinner, Modal } from "../../../../ui"
import Upload from "../Upload"

/**
 * mode: "add" | "edit" | "view"
 * data: { sectionId } for add; the lecture (+ sectionId) for edit/view
 */
export default function SubSectionModal({ mode, data, onClose, defaultTitle = "" }) {
  const dispatch = useDispatch()
  const view = mode === "view"
  const [form, setForm] = useState({
    title: data.title || defaultTitle,
    description: data.description || "",
    notes: data.notes || "",
  })
  const [video, setVideo] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const set = (k, v) => {
    setErrors((e) => ({ ...e, [k]: undefined }))
    setForm((f) => ({ ...f, [k]: v }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!form.title.trim()) er.title = "Required"
    if (!form.description.trim()) er.description = "Required"
    if (mode === "add" && !video) er.video = "Upload the lecture video"
    setErrors(er)
    if (Object.keys(er).length) return

    const fd = new FormData()
    fd.append("sectionId", data.sectionId)
    let result
    setSaving(true)
    if (mode === "add") {
      fd.append("title", form.title)
      fd.append("description", form.description)
      fd.append("notes", form.notes)
      fd.append("video", video)
      result = await createSubSection(fd)
    } else {
      fd.append("subSectionId", data._id)
      let changed = Boolean(video)
      ;["title", "description", "notes"].forEach((k) => {
        if (form[k] !== (data[k] || "")) {
          fd.append(k, form[k])
          changed = true
        }
      })
      if (video) fd.append("video", video)
      if (!changed) {
        setSaving(false)
        return onClose()
      }
      result = await updateSubSection(fd)
    }
    setSaving(false)
    if (result) {
      dispatch(setCourse(result))
      onClose()
    }
  }

  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      size="max-w-2xl"
      title={mode === "add" ? "Add lecture" : mode === "edit" ? "Edit lecture" : "Lecture"}
    >
      <form onSubmit={submit} className="space-y-4">
        <Upload video value={video} onChange={setVideo} existingUrl={data.videoUrl} error={errors.video} disabled={view} />
        <div>
          <label className="label" htmlFor="lec-title">Title</label>
          <input
            id="lec-title"
            disabled={view}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={cn("input", errors.title && "input-error")}
          />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>
        <div>
          <label className="label" htmlFor="lec-desc">Short description</label>
          <textarea
            id="lec-desc"
            rows={2}
            disabled={view}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={cn("input", errors.description && "input-error")}
          />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>
        <div>
          <label className="label flex items-center gap-2" htmlFor="lec-notes">
            Lecture notes / transcript
            <span className="chip border-brand-500/30 bg-brand-500/10 text-[10px] text-brand-200">
              <HiSparkles /> powers the AI tutor
            </span>
          </label>
          <textarea
            id="lec-notes"
            rows={7}
            disabled={view}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Key explanations, code snippets, definitions… (Markdown). The richer the notes, the better the AI tutor and quizzes."
            className="input font-mono text-sm"
          />
          <p className="mt-1 text-xs text-ink-500">Shown to enrolled students under the video.</p>
        </div>
        {!view && (
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <><InlineSpinner /> {mode === "add" ? "Uploading…" : "Saving…"}</> : mode === "add" ? "Add lecture" : "Save changes"}
            </button>
          </div>
        )}
      </form>
    </Modal>
  )
}
