import { useState } from "react"
import { toast } from "react-hot-toast"
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiEdit2,
  FiEye,
  FiPlayCircle,
  FiPlus,
  FiTrash2,
  FiX,
} from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import { useDispatch, useSelector } from "react-redux"

import {
  createSection,
  deleteSection,
  deleteSubSection,
  updateSection,
} from "../../../../../services/operations/courseDetailsAPI"
import { setAiOutline, setCourse, setStep } from "../../../../../slices/courseSlice"
import { ConfirmationModal, InlineSpinner } from "../../../../ui"
import SubSectionModal from "./SubSectionModal"

function SectionTitle({ section, courseId }) {
  const dispatch = useDispatch()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(section.sectionName)

  const save = async () => {
    if (!name.trim() || name === section.sectionName) return setEditing(false)
    const result = await updateSection({ sectionName: name, sectionId: section._id, courseId })
    if (result) dispatch(setCourse(result))
    setEditing(false)
  }

  return editing ? (
    <div className="flex flex-1 items-center gap-2">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") save()
          if (e.key === "Escape") setEditing(false)
        }}
        className="input py-1.5 text-sm"
      />
      <button onClick={save} className="btn-ghost btn-sm" aria-label="Save"><FiCheck /></button>
      <button onClick={() => setEditing(false)} className="btn-ghost btn-sm" aria-label="Cancel"><FiX /></button>
    </div>
  ) : (
    <button onClick={() => setEditing(true)} className="group flex flex-1 items-center gap-2 text-left">
      <span className="font-semibold text-white">{section.sectionName}</span>
      <FiEdit2 className="text-xs text-ink-500 opacity-0 transition group-hover:opacity-100" />
    </button>
  )
}

export default function CourseBuilderForm() {
  const dispatch = useDispatch()
  const { course, aiOutline } = useSelector((state) => state.course)
  const [sectionName, setSectionName] = useState("")
  const [adding, setAdding] = useState(false)
  const [modal, setModal] = useState(null) // { mode, data, defaultTitle }
  const [confirm, setConfirm] = useState(null)
  const [applyingOutline, setApplyingOutline] = useState(false)

  const sections = course?.courseContent || []

  const addSection = async (e) => {
    e?.preventDefault()
    if (!sectionName.trim()) return
    setAdding(true)
    const result = await createSection({ sectionName, courseId: course._id })
    setAdding(false)
    if (result) {
      dispatch(setCourse(result))
      setSectionName("")
    }
  }

  // Create the AI-suggested sections (lecture titles become hints)
  const applyOutline = async () => {
    setApplyingOutline(true)
    let latest = null
    for (const s of aiOutline) {
      const result = await createSection({ sectionName: s.sectionName, courseId: course._id })
      if (result) latest = result
    }
    setApplyingOutline(false)
    if (latest) dispatch(setCourse(latest))
    dispatch(setAiOutline(aiOutline.map((s) => ({ ...s, applied: true }))))
  }

  const hintsFor = (section) =>
    aiOutline.find((s) => s.sectionName === section.sectionName)?.lectures || []

  const removeSection = (section) =>
    setConfirm({
      text1: `Delete "${section.sectionName}"?`,
      text2: "All lectures in this section will be deleted.",
      btn1Text: "Delete",
      btn2Text: "Cancel",
      danger: true,
      btn1Handler: async () => {
        setConfirm(null)
        const result = await deleteSection({ sectionId: section._id, courseId: course._id })
        if (result) dispatch(setCourse(result))
      },
      btn2Handler: () => setConfirm(null),
    })

  const removeLecture = (lecture, sectionId) =>
    setConfirm({
      text1: `Delete "${lecture.title}"?`,
      text2: "The video and notes will be removed.",
      btn1Text: "Delete",
      btn2Text: "Cancel",
      danger: true,
      btn1Handler: async () => {
        setConfirm(null)
        const result = await deleteSubSection({ subSectionId: lecture._id, sectionId })
        if (result) dispatch(setCourse(result))
      },
      btn2Handler: () => setConfirm(null),
    })

  const next = () => {
    if (!sections.length) return toast.error("Add at least one section")
    if (sections.some((s) => !s.subSection.length)) return toast.error("Every section needs at least one lecture")
    dispatch(setStep(3))
  }

  const pendingOutline = aiOutline.length > 0 && !aiOutline[0].applied && sections.length === 0

  return (
    <div className="space-y-6">
      {pendingOutline && (
        <div className="rounded-2xl border border-brand-500/30 bg-gradient-to-br from-brand-500/10 to-aqua-500/5 p-5">
          <div className="flex items-center gap-2 font-semibold text-white">
            <HiSparkles className="text-brand-300" /> AI-suggested curriculum
          </div>
          <ol className="mt-3 space-y-1 text-sm text-ink-200">
            {aiOutline.map((s, i) => (
              <li key={i}>
                <span className="font-medium text-white">{i + 1}. {s.sectionName}</span>
                <span className="text-ink-400"> ({s.lectures.length} lectures)</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex gap-2">
            <button onClick={applyOutline} disabled={applyingOutline} className="btn-primary btn-sm">
              {applyingOutline ? <InlineSpinner /> : <><FiCheck /> Use these sections</>}
            </button>
            <button onClick={() => dispatch(setAiOutline([]))} className="btn-ghost btn-sm">Dismiss</button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {sections.map((section, si) => (
          <div key={section._id} className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-ink-700 bg-ink-850 px-5 py-3">
              <span className="text-xs font-semibold text-ink-500">S{si + 1}</span>
              <SectionTitle section={section} courseId={course._id} />
              <button onClick={() => removeSection(section)} className="btn-ghost btn-sm text-rose-300" aria-label="Delete section">
                <FiTrash2 />
              </button>
            </div>
            <ul className="divide-y divide-ink-800">
              {section.subSection.map((lec) => (
                <li key={lec._id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <FiPlayCircle className="shrink-0 text-ink-400" />
                  <span className="flex-1 truncate text-ink-100">{lec.title}</span>
                  {lec.notes && (
                    <span className="hidden text-[10px] text-brand-300 sm:inline" title="Has notes for the AI tutor">
                      <HiSparkles className="inline" /> notes
                    </span>
                  )}
                  <button onClick={() => setModal({ mode: "view", data: { ...lec, sectionId: section._id } })} className="btn-ghost btn-sm" aria-label="View">
                    <FiEye />
                  </button>
                  <button onClick={() => setModal({ mode: "edit", data: { ...lec, sectionId: section._id } })} className="btn-ghost btn-sm" aria-label="Edit">
                    <FiEdit2 />
                  </button>
                  <button onClick={() => removeLecture(lec, section._id)} className="btn-ghost btn-sm text-rose-300" aria-label="Delete">
                    <FiTrash2 />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2 px-5 py-3">
              <button
                onClick={() => setModal({ mode: "add", data: { sectionId: section._id } })}
                className="btn-ghost btn-sm text-brand-300"
              >
                <FiPlus /> Add lecture
              </button>
              {hintsFor(section)
                .filter((t) => !section.subSection.some((l) => l.title === t))
                .map((t) => (
                  <button
                    key={t}
                    onClick={() => setModal({ mode: "add", data: { sectionId: section._id }, defaultTitle: t })}
                    className="chip border-dashed border-brand-500/40 text-brand-200 hover:bg-brand-500/10"
                    title="AI-suggested lecture"
                  >
                    <FiPlus size={10} /> {t}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={addSection} className="card flex flex-col gap-3 p-4 sm:flex-row">
        <input
          value={sectionName}
          onChange={(e) => setSectionName(e.target.value)}
          placeholder={sections.length ? "New section name" : "Name your first section, e.g. Getting started"}
          className="input"
        />
        <button disabled={adding || !sectionName.trim()} className="btn-secondary shrink-0">
          {adding ? <InlineSpinner /> : <><FiPlus /> Add section</>}
        </button>
      </form>

      <div className="flex justify-between gap-3">
        <button onClick={() => dispatch(setStep(1))} className="btn-secondary">
          <FiArrowLeft /> Back
        </button>
        <button onClick={next} className="btn-primary">
          Continue <FiArrowRight />
        </button>
      </div>

      {modal && (
        <SubSectionModal
          mode={modal.mode}
          data={modal.data}
          defaultTitle={modal.defaultTitle}
          onClose={() => setModal(null)}
        />
      )}
      <ConfirmationModal modalData={confirm} />
    </div>
  )
}
