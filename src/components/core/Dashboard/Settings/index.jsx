import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { FiTrash2, FiUpload } from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"

import {
  changePassword,
  deleteProfile,
  updateDisplayPicture,
  updateProfile,
} from "../../../../services/operations/SettingsAPI"
import { PasswordInput } from "../../Auth/AuthLayout"
import { ConfirmationModal, InlineSpinner, PageHeader } from "../../../ui"

const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say", "Other"]

function Section({ title, description, children }) {
  return (
    <section className="card p-6">
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="mt-1 text-sm text-ink-400">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function ProfilePicture() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.profile)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)

  const pick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const upload = async () => {
    const formData = new FormData()
    formData.append("displayPicture", file)
    setBusy(true)
    const ok = await dispatch(updateDisplayPicture(formData))
    setBusy(false)
    if (ok) setFile(null)
  }

  return (
    <Section title="Profile picture">
      <div className="flex items-center gap-5">
        <img src={preview || user?.image} alt="" className="h-20 w-20 rounded-2xl object-cover" />
        <div className="flex flex-wrap gap-2">
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={pick} />
          <button onClick={() => inputRef.current.click()} className="btn-secondary btn-sm">
            Choose image
          </button>
          {file && (
            <button onClick={upload} disabled={busy} className="btn-primary btn-sm">
              {busy ? <InlineSpinner /> : <><FiUpload /> Upload</>}
            </button>
          )}
        </div>
      </div>
    </Section>
  )
}

function ProfileForm() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.profile)
  const d = user?.additionalDetails || {}
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      dateOfBirth: d.dateOfBirth || "",
      gender: d.gender || "",
      contactNumber: d.contactNumber || "",
      about: d.about || "",
    },
  })

  return (
    <Section title="Personal information">
      <form onSubmit={handleSubmit((data) => dispatch(updateProfile(data)))} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="firstName">First name</label>
          <input id="firstName" className="input" {...register("firstName", { required: true })} />
        </div>
        <div>
          <label className="label" htmlFor="lastName">Last name</label>
          <input id="lastName" className="input" {...register("lastName", { required: true })} />
        </div>
        <div>
          <label className="label" htmlFor="dateOfBirth">Date of birth</label>
          <input
            id="dateOfBirth"
            type="date"
            max={new Date().toISOString().split("T")[0]}
            className="input"
            {...register("dateOfBirth")}
          />
        </div>
        <div>
          <label className="label" htmlFor="gender">Gender</label>
          <select id="gender" className="input" {...register("gender")}>
            <option value="">Select</option>
            {GENDERS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="contactNumber">Phone number</label>
          <input id="contactNumber" inputMode="tel" className="input" {...register("contactNumber")} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="about">About</label>
          <textarea id="about" rows={4} className="input" placeholder="A short bio" {...register("about")} />
        </div>
        <div className="sm:col-span-2 flex justify-end">
          <button disabled={isSubmitting || !isDirty} className="btn-primary">
            {isSubmitting ? <InlineSpinner /> : "Save changes"}
          </button>
        </div>
      </form>
    </Section>
  )
}

function PasswordForm() {
  const [form, setForm] = useState({ oldPassword: "", newPassword: "" })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const onChange = (e) => {
    setError("")
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }
  const submit = async (e) => {
    e.preventDefault()
    if (form.newPassword.length < 8) return setError("New password must be at least 8 characters")
    setBusy(true)
    const ok = await changePassword(form)
    setBusy(false)
    if (ok) setForm({ oldPassword: "", newPassword: "" })
  }
  return (
    <Section title="Password">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="oldPassword">Current password</label>
          <PasswordInput id="oldPassword" name="oldPassword" value={form.oldPassword} onChange={onChange} autoComplete="current-password" />
        </div>
        <div>
          <label className="label" htmlFor="newPassword">New password</label>
          <PasswordInput id="newPassword" name="newPassword" value={form.newPassword} onChange={onChange} autoComplete="new-password" />
        </div>
        {error && <p className="field-error sm:col-span-2">{error}</p>}
        <div className="sm:col-span-2 flex justify-end">
          <button disabled={busy} className="btn-primary">
            {busy ? <InlineSpinner /> : "Update password"}
          </button>
        </div>
      </form>
    </Section>
  )
}

function DangerZone() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  return (
    <section className="card border-rose-500/30 bg-rose-500/[0.04] p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h3 className="font-semibold text-rose-300">Delete account</h3>
          <p className="mt-1 text-sm text-ink-400">
            This permanently deletes your account, progress and enrollments. It can't be undone.
          </p>
        </div>
        <button
          className="btn-danger"
          onClick={() =>
            setModal({
              text1: "Delete your account?",
              text2: "All your data will be permanently removed.",
              btn1Text: "Delete forever",
              btn2Text: "Cancel",
              danger: true,
              btn1Handler: () => dispatch(deleteProfile(navigate)),
              btn2Handler: () => setModal(null),
            })
          }
        >
          <FiTrash2 /> Delete account
        </button>
      </div>
      <ConfirmationModal modalData={modal} />
    </section>
  )
}

export default function Settings() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your profile and account." />
      <ProfilePicture />
      <ProfileForm />
      <PasswordForm />
      <DangerZone />
    </div>
  )
}
