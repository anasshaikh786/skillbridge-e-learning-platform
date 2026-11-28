import { useState } from "react"
import {
  FiBookOpen,
  FiGrid,
  FiHeart,
  FiLayers,
  FiLogOut,
  FiPlusCircle,
  FiSettings,
  FiShoppingCart,
  FiUser,
} from "react-icons/fi"
import { useDispatch, useSelector } from "react-redux"
import { NavLink, useNavigate } from "react-router-dom"

import { logout } from "../../../services/operations/authAPI"
import { ACCOUNT_TYPE } from "../../../utils/constants"
import { cn, ConfirmationModal } from "../../ui"

const LINKS = {
  [ACCOUNT_TYPE.INSTRUCTOR]: [
    ["/dashboard/instructor", "Dashboard", FiGrid],
    ["/dashboard/my-courses", "My courses", FiLayers],
    ["/dashboard/add-course", "Create course", FiPlusCircle],
  ],
  [ACCOUNT_TYPE.STUDENT]: [
    ["/dashboard/enrolled-courses", "My learning", FiBookOpen],
    ["/dashboard/wishlist", "Wishlist", FiHeart],
    ["/dashboard/cart", "Cart", FiShoppingCart],
  ],
}

const COMMON = [
  ["/dashboard/my-profile", "Profile", FiUser],
  ["/dashboard/settings", "Settings", FiSettings],
]

const itemClass = ({ isActive }) =>
  cn(
    "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
    isActive
      ? "bg-gradient-to-r from-brand-500/20 to-transparent text-white shadow-[inset_2px_0_0_0] shadow-brand-400"
      : "text-ink-300 hover:bg-ink-800 hover:text-white"
  )

export default function Sidebar() {
  const { user } = useSelector((state) => state.profile)
  const { totalItems } = useSelector((state) => state.cart)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  const links = [...(LINKS[user?.accountType] || []), ...COMMON]

  return (
    <>
      <aside className="lg:w-60 lg:shrink-0">
        <div className="lg:sticky lg:top-24">
          <div className="mb-4 hidden items-center gap-3 rounded-2xl border border-ink-700 bg-ink-900 p-3 lg:flex">
            <img src={user?.image} alt="" className="h-10 w-10 rounded-xl object-cover" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-ink-400">{user?.accountType}</p>
            </div>
          </div>
          <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-col lg:overflow-visible">
            {links.map(([to, label, Icon], i) => (
              <div key={to} className="contents">
                {i === links.length - COMMON.length && (
                  <div className="my-2 hidden h-px bg-ink-800 lg:block" />
                )}
                <NavLink to={to} className={itemClass}>
                  <Icon /> {label}
                  {to.endsWith("/cart") && totalItems > 0 && (
                    <span className="ml-auto rounded-full bg-brand-500 px-1.5 text-[11px] font-bold text-white">
                      {totalItems}
                    </span>
                  )}
                </NavLink>
              </div>
            ))}
            <button
              onClick={() =>
                setModal({
                  text1: "Log out?",
                  text2: "You'll need to log in again to continue learning.",
                  btn1Text: "Log out",
                  btn2Text: "Cancel",
                  danger: true,
                  btn1Handler: () => dispatch(logout(navigate)),
                  btn2Handler: () => setModal(null),
                })
              }
              className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-300 transition hover:bg-rose-500/10 hover:text-rose-300"
            >
              <FiLogOut /> Log out
            </button>
          </nav>
        </div>
      </aside>
      <ConfirmationModal modalData={modal} />
    </>
  )
}
