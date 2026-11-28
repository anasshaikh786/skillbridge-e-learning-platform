import { FiEdit2 } from "react-icons/fi"
import { useSelector } from "react-redux"
import { Link } from "react-router-dom"

import { formattedDate } from "../../../utils/dateFormatter"
import { PageHeader } from "../../ui"

function Field({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-1 text-sm text-white">{value || <span className="text-ink-500">Not added</span>}</p>
    </div>
  )
}

export default function MyProfile() {
  const { user } = useSelector((state) => state.profile)
  const details = user?.additionalDetails || {}
  const edit = (
    <Link to="/dashboard/settings" className="btn-secondary btn-sm">
      <FiEdit2 /> Edit
    </Link>
  )

  return (
    <div className="space-y-6">
      <PageHeader title="My profile" subtitle="How you appear on SkillBridge." />

      <div className="card relative overflow-hidden p-6">
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-r from-brand-600/40 to-aqua-600/30" />
        <div className="relative flex flex-col gap-4 pt-10 sm:flex-row sm:items-end">
          <img
            src={user?.image}
            alt=""
            className="h-24 w-24 rounded-2xl border-4 border-ink-850 object-cover"
          />
          <div className="flex-1">
            <h2 className="text-xl font-bold">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-sm text-ink-300">{user?.email}</p>
          </div>
          {edit}
        </div>
      </div>

      <div className="card p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">About</h3>
        </div>
        <p className="text-sm leading-6 text-ink-200">
          {details.about || <span className="text-ink-500">Write a short bio in settings.</span>}
        </p>
      </div>

      <div className="card p-6">
        <h3 className="mb-5 font-semibold">Personal details</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" value={user?.firstName} />
          <Field label="Last name" value={user?.lastName} />
          <Field label="Email" value={user?.email} />
          <Field label="Phone" value={details.contactNumber} />
          <Field label="Gender" value={details.gender} />
          <Field label="Date of birth" value={details.dateOfBirth && formattedDate(details.dateOfBirth)} />
          <Field label="Account type" value={user?.accountType} />
          <Field label="Member since" value={user?.createdAt && formattedDate(user.createdAt)} />
        </div>
      </div>
    </div>
  )
}
