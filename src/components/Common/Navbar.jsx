import { useEffect, useRef, useState } from "react"
import { FiChevronDown, FiMenu, FiSearch, FiShoppingCart, FiX } from "react-icons/fi"
import { useSelector } from "react-redux"
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom"

import useOnClickOutside from "../../hooks/useOnClickOutside"
import { fetchCourseCategories } from "../../services/operations/courseDetailsAPI"
import { ACCOUNT_TYPE } from "../../utils/constants"
import { slugify } from "../../utils/slug"
import ProfileDropdown from "../core/Auth/ProfileDropdown"
import { cn, Logo } from "../ui"

const linkClass = ({ isActive }) =>
  cn(
    "rounded-lg px-3 py-2 text-sm font-medium transition",
    isActive ? "text-white" : "text-ink-300 hover:text-white"
  )

function CatalogMenu({ categories }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const location = useLocation()
  useOnClickOutside(ref, () => setOpen(false))
  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        className={cn(
          "flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition",
          location.pathname.startsWith("/catalog") ? "text-white" : "text-ink-300 hover:text-white"
        )}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        Catalog <FiChevronDown className={cn("transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-1/2 top-full z-50 w-[320px] -translate-x-1/2 pt-2">
          <div className="card animate-fade-up bg-ink-850 p-2">
            <Link
              to="/catalog"
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-white hover:bg-ink-700"
            >
              Browse all courses <span className="text-brand-300">→</span>
            </Link>
            <div className="my-1 h-px bg-ink-700" />
            {categories.length === 0 ? (
              <p className="px-3 py-3 text-sm text-ink-400">Loading categories…</p>
            ) : (
              categories.map((c) => (
                <Link
                  key={c._id}
                  to={`/catalog/${slugify(c.name)}`}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-ink-200 hover:bg-ink-700 hover:text-white"
                >
                  {c.name}
                  <span className="text-xs text-ink-400">{c.courseCount || 0}</span>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { token } = useSelector((state) => state.auth)
  const { user } = useSelector((state) => state.profile)
  const { totalItems } = useSelector((state) => state.cart)
  const location = useLocation()
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [query, setQuery] = useState("")

  useEffect(() => {
    let cancelled = false
    const load = async (attempt = 0) => {
      try {
        const data = await fetchCourseCategories()
        if (!cancelled) setCategories(data)
      } catch {
        // backend may be cold-starting: retry a few times quietly
        if (!cancelled && attempt < 3) setTimeout(() => load(attempt + 1), 4000)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const isStudent = user?.accountType === ACCOUNT_TYPE.STUDENT

  const onSearch = (e) => {
    e.preventDefault()
    if (!query.trim()) return
    navigate(`/catalog?search=${encodeURIComponent(query.trim())}`)
    setQuery("")
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-300",
        scrolled || location.pathname !== "/"
          ? "border-ink-800 bg-ink-950/80 backdrop-blur-xl"
          : "border-transparent bg-transparent"
      )}
    >
      <div className="container-x flex h-16 items-center gap-4">
        <Logo />

        <nav className="ml-4 hidden items-center lg:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <CatalogMenu categories={categories} />
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          <NavLink to="/contact" className={linkClass}>
            Contact
          </NavLink>
        </nav>

        <form onSubmit={onSearch} className="ml-auto hidden max-w-xs flex-1 md:block">
          <label className="relative block">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses"
              className="input h-10 rounded-full py-2 pl-9 text-sm"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {isStudent && (
            <Link
              to="/dashboard/cart"
              className="relative grid h-10 w-10 place-items-center rounded-full text-ink-200 hover:bg-ink-800 hover:text-white"
              aria-label="Cart"
            >
              <FiShoppingCart className="text-lg" />
              {totalItems > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </Link>
          )}
          {token ? (
            <ProfileDropdown />
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary btn-sm">
                Get started
              </Link>
            </div>
          )}
          <button
            className="grid h-10 w-10 place-items-center rounded-full text-ink-200 hover:bg-ink-800 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-up border-t border-ink-800 bg-ink-950/95 backdrop-blur-xl lg:hidden">
          <div className="container-x flex flex-col gap-1 py-4">
            <form onSubmit={onSearch} className="mb-2 md:hidden">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses"
                className="input"
              />
            </form>
            {[
              ["/", "Home"],
              ["/catalog", "All courses"],
              ["/about", "About"],
              ["/contact", "Contact"],
            ].map(([to, label]) => (
              <NavLink key={to} to={to} end className={linkClass}>
                {label}
              </NavLink>
            ))}
            <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-1">
              {categories.map((c) => (
                <Link
                  key={c._id}
                  to={`/catalog/${slugify(c.name)}`}
                  className="rounded-lg px-3 py-2 text-sm text-ink-300 hover:bg-ink-800 hover:text-white"
                >
                  {c.name}
                </Link>
              ))}
            </div>
            {!token && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-secondary">
                  Log in
                </Link>
                <Link to="/signup" className="btn-primary">
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
