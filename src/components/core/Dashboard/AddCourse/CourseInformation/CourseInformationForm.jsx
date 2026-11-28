import { useEffect, useState } from "react"
import { toast } from "react-hot-toast"
import { FiArrowRight } from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import { useDispatch, useSelector } from "react-redux"

import { courseAssist } from "../../../../../services/operations/aiAPI"
import {
  addCourseDetails,
  editCourseDetails,
  fetchCourseCategories,
} from "../../../../../services/operations/courseDetailsAPI"
import { setAiOutline, setCourse, setEditCourse, setStep } from "../../../../../slices/courseSlice"
import { cn, InlineSpinner } from "../../../../ui"
import Upload from "../Upload"
import ChipInput from "./ChipInput"

const LEVELS = ["Beginner", "Intermediate", "Advanced", "All Levels"]

const fromCourse = (c) => ({
  courseName: c?.courseName || "",
  courseDescription: c?.courseDescription || "",
  price: c?.price ?? "",
  category: c?.category?._id || c?.category || "",
  level: c?.level || "All Levels",
  language: c?.language || "English",
  tag: c?.tag || [],
  whatYouWillLearn: c?.whatYouWillLearn || "",
  instructions: c?.instructions || [],
})

export default function CourseInformationForm() {
  const dispatch = useDispatch()
  const { course, editCourse } = useSelector((state) => state.course)
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(() => fromCourse(course))
  const [thumbnail, setThumbnail] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [brief, setBrief] = useState("")
  const [aiBusy, setAiBusy] = useState(false)

  useEffect(() => {
    fetchCourseCategories()
      .then(setCategories)
      .catch(() => toast.error("Could not load categories"))
  }, [])

  const set = (key, value) => {
    setErrors((e) => ({ ...e, [key]: undefined }))
    setForm((f) => ({ ...f, [key]: value }))
  }

  const draftWithAI = async () => {
    if (!form.courseName.trim()) {
      setErrors((e) => ({ ...e, courseName: "Add a title first. The AI drafts from it" }))
      return
    }
    setAiBusy(true)
    const res = await courseAssist({ courseName: form.courseName, brief, level: form.level })
    setAiBusy(false)
    if (!res.ok) return toast.error(res.message)
    const d = res.draft
    setForm((f) => ({
      ...f,
      courseDescription: d.courseDescription || f.courseDescription,
      whatYouWillLearn: d.whatYouWillLearn || f.whatYouWillLearn,
      tag: d.tags?.length ? d.tags.slice(0, 8) : f.tag,
      instructions: d.instructions?.length ? d.instructions : f.instructions,
    }))
    dispatch(setAiOutline(d.suggestedSections))
    toast.success("Draft ready. Review and edit anything you like")
  }

  const validate = () => {
    const e = {}
    if (!form.courseName.trim()) e.courseName = "Required"
    if (!form.courseDescription.trim()) e.courseDescription = "Required"
    if (form.price === "" || Number(form.price) < 0) e.price = "Enter 0 for a free course"
    if (!form.category) e.category = "Choose a category"
    if (!form.tag.length) e.tag = "Add at least one tag"
    if (!form.whatYouWillLearn.trim()) e.whatYouWillLearn = "Required"
    if (!editCourse && !thumbnail) e.thumbnail = "Add a thumbnail"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) return toast.error("Please fix the highlighted fields")

    const fd = new FormData()
    const original = fromCourse(course)
    let changed = false
    Object.entries(form).forEach(([key, value]) => {
      const same = JSON.stringify(original[key]) === JSON.stringify(value)
      if (editCourse && same) return
      changed = true
      fd.append(key, Array.isArray(value) ? JSON.stringify(value) : value)
    })
    if (thumbnail) {
      fd.append("thumbnailImage", thumbnail)
      changed = true
    }

    if (editCourse && !changed) {
      dispatch(setStep(2))
      return
    }

    setSaving(true)
    let result
    if (editCourse) {
      fd.append("courseId", course._id)
      result = await editCourseDetails(fd)
    } else {
      fd.append("status", "Draft")
      result = await addCourseDetails(fd)
    }
    setSaving(false)
    if (result) {
      dispatch(setCourse(result))
      // From now on the wizard edits this draft (going "Back" must not create a duplicate)
      dispatch(setEditCourse(true))
      setThumbnail(null)
      dispatch(setStep(2))
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div className="card space-y-5 p-6">
        <div>
          <label htmlFor="courseName" className="label">Course title</label>
          <input
            id="courseName"
            value={form.courseName}
            onChange={(e) => set("courseName", e.target.value)}
            placeholder="e.g. Modern React from Zero to Hooks"
            className={cn("input", errors.courseName && "input-error")}
          />
          {errors.courseName && <p className="field-error">{errors.courseName}</p>}
        </div>

        {/* AI assistant */}
        <div className="rounded-2xl border border-brand-500/30 bg-gradient-to-br from-brand-500/10 to-aqua-500/5 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <HiSparkles className="text-brand-300" /> AI course assistant
          </div>
          <p className="mt-1 text-xs text-ink-300">
            Drafts the description, learning outcomes, tags, requirements and a curriculum outline from your title.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Optional: who it's for, what they'll build…"
              className="input text-sm"
            />
            <button type="button" onClick={draftWithAI} disabled={aiBusy} className="btn-primary shrink-0">
              {aiBusy ? <><InlineSpinner /> Drafting…</> : <><HiSparkles /> Draft with AI</>}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="courseDescription" className="label">Description</label>
          <textarea
            id="courseDescription"
            rows={5}
            value={form.courseDescription}
            onChange={(e) => set("courseDescription", e.target.value)}
            placeholder="Who is this course for and what will they achieve?"
            className={cn("input", errors.courseDescription && "input-error")}
          />
          {errors.courseDescription && <p className="field-error">{errors.courseDescription}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="price" className="label">Price (₹)</label>
            <input
              id="price"
              type="number"
              min="0"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              placeholder="0 for free"
              className={cn("input", errors.price && "input-error")}
            />
            {errors.price && <p className="field-error">{errors.price}</p>}
          </div>
          <div>
            <label htmlFor="category" className="label">Category</label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className={cn("input", errors.category && "input-error")}
            >
              <option value="">{categories.length ? "Choose a category" : "Loading…"}</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            {errors.category && <p className="field-error">{errors.category}</p>}
          </div>
          <div>
            <label htmlFor="level" className="label">Level</label>
            <select id="level" value={form.level} onChange={(e) => set("level", e.target.value)} className="input">
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="language" className="label">Language</label>
            <input id="language" value={form.language} onChange={(e) => set("language", e.target.value)} className="input" />
          </div>
        </div>

        <ChipInput
          label="Tags"
          values={form.tag}
          onChange={(v) => set("tag", v)}
          placeholder="Type a tag and press Enter"
          error={errors.tag}
        />

        <Upload
          label="Thumbnail"
          value={thumbnail}
          onChange={(f) => {
            setThumbnail(f)
            setErrors((e) => ({ ...e, thumbnail: undefined }))
          }}
          existingUrl={course?.thumbnail}
          error={errors.thumbnail}
        />

        <div>
          <label htmlFor="whatYouWillLearn" className="label">What students will learn</label>
          <textarea
            id="whatYouWillLearn"
            rows={6}
            value={form.whatYouWillLearn}
            onChange={(e) => set("whatYouWillLearn", e.target.value)}
            placeholder={"- Build components\n- Manage state with hooks"}
            className={cn("input font-mono text-sm", errors.whatYouWillLearn && "input-error")}
          />
          <p className="mt-1 text-xs text-ink-500">Markdown supported. Use "- " for bullet points.</p>
          {errors.whatYouWillLearn && <p className="field-error">{errors.whatYouWillLearn}</p>}
        </div>

        <ChipInput
          label="Requirements"
          mode="list"
          values={form.instructions}
          onChange={(v) => set("instructions", v)}
          placeholder="e.g. Basic JavaScript"
        />
      </div>

      <div className="flex justify-end gap-3">
        {editCourse && (
          <button type="button" onClick={() => dispatch(setStep(2))} className="btn-secondary">
            Skip to curriculum
          </button>
        )}
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <InlineSpinner /> : <>{editCourse ? "Save & continue" : "Create & continue"} <FiArrowRight /></>}
        </button>
      </div>
    </form>
  )
}
