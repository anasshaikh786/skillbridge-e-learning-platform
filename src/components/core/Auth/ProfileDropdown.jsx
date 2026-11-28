import { useRef, useState } from "react"
import {
  FiBookOpen,
  FiGrid,
  FiHeart,
  FiLogOut,
  FiPlusCircle,
  FiSettings,
  FiUser,
} from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { Link, useNavigate } from "react-router-dom"

import useOnClickOutside from "../../../hooks/useOnClickOutside"
import { logout } from "../../../services/operations/authAPI"
import { ACCOUNT_TYPE } from "../../../utils/constants"

export default function ProfileDropdown() {
  const { user } = useSelector((state) => state.profile)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useOnClickOutside(ref, () => setOpen(false))

  if (!user) return null
  const isInstructor = user.accountType === ACCOUNT_TYPE.INSTRUCTOR

  const items = isInstructor
    ? [
        ["/dashboard/instructor", "Dashboard", FiGrid],
        ["/dashboard/my-courses", "My courses", FiBookOpen],
        ["/dashboard/add-course", "Create course", FiPlusCircle],
      ]
    : [
        ["/dashboard/enrolled-courses", "My learning", FiBookOpen],
        ["/dashboard/wishlist", "Wishlist", FiHeart],
      ]
  items.push(["/dashboard/my-profile", "Profile", FiUser], ["/dashboard/settings", "Settings", FiSettings])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-ink-700 bg-ink-850 p-1 pr-3 transition hover:border-ink-500"
        aria-expanded={open}
      >
        <img src={user.image} alt="" className="h-8 w-8 rounded-full object-cover" />
        <span className="hidden text-sm font-medium text-ink-100 sm:block">{user.firstName}</span>
      </button>
      {open && (
        <div className="card absolute right-0 top-[calc(100%+8px)] z-50 w-60 animate-fade-up bg-ink-850 p-2">
          <div className="border-b border-ink-700 px-3 pb-3 pt-1">
            <p className="truncate text-sm font-semibold text-white">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-xs text-ink-400">{user.email}</p>
            <span className="chip mt-2 border-brand-500/30 bg-brand-500/10 text-brand-200">
              {user.accountType}
            </span>
          </div>
          <div className="py-1">
            {items.map(([to, label, Icon]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-200 hover:bg-ink-700 hover:text-white"
              >
                <Icon /> {label}
              </Link>
            ))}
          </div>
          <button
            onClick={() => {
              setOpen(false)
              dispatch(logout(navigate))
            }}
            className="flex w-full items-center gap-3 rounded-lg border-t border-ink-700 px-3 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10"
          >
            <FiLogOut /> Log out
          </button>
        </div>
      )}
    </div>
  )
}
