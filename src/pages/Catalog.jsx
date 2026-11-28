import { useEffect, useMemo, useState } from "react"
import { FiSearch, FiX } from "react-icons/fi"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"

import CourseCard, { CourseCardSkeleton } from "../components/Common/CourseCard"
import Footer from "../components/Common/Footer"
import { cn, EmptyState, ErrorState } from "../components/ui"
import { errorMessage } from "../services/apiConnector"
import { fetchCourseCategories, getAllCourses } from "../services/operations/courseDetailsAPI"
import { slugify } from "../utils/slug"

const SORTS = [
  ["popular", "Most popular"],
  ["newest", "Newest"],
  ["rating", "Highest rated"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
]
const LEVELS = ["Beginner", "Intermediate", "Advanced", "All Levels"]

/**
 * One page for both /catalog (all courses) and /catalog/:catalogName.
 * Filters live in the URL so results are shareable and survive refresh.
 */
export default function Catalog() {
  const { catalogName } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const search = params.get("search") || ""
  const sort = params.get("sort") || "popular"
  const level = params.get("level") || ""
  const price = params.get("price") || ""

  const [categories, setCategories] = useState(null)
  const [catError, setCatError] = useState(null)
  const [state, setState] = useState({ loading: true, courses: [], error: null })
  const [searchInput, setSearchInput] = useState(search)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  useEffect(() => {
    fetchCourseCategories()
      .then((c) => {
        setCategories(c)
        setCatError(null)
      })
      .catch((e) => setCatError(errorMessage(e)))
  }, [reload])

  const category = useMemo(
    () => (catalogName && categories ? categories.find((c) => slugify(c.name) === catalogName) : null),
    [catalogName, categories]
  )
  const unknownCategory = Boolean(catalogName && categories && !category)

  useEffect(() => {
    // Wait for categories to resolve the slug to an id
    if (catalogName && !categories) return
    if (unknownCategory) return
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    getAllCourses({
      search: search || undefined,
      sort,
      level: level || undefined,
      price: price || undefined,
      category: category?._id,
    })
      .then((courses) => !cancelled && setState({ loading: false, courses, error: null }))
      .catch((e) => !cancelled && setState({ loading: false, courses: [], error: errorMessage(e) }))
    return () => {
      cancelled = true
    }
  }, [catalogName, categories, category, unknownCategory, search, sort, level, price, reload])

  const update = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const onSearch = (e) => {
    e.preventDefault()
    update("search", searchInput.trim())
  }

  const hasFilters = search || level || price
  const title = category ? category.name : search ? `Results for "${search}"` : "All courses"

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-800">
        <div className="aurora pointer-events-none absolute inset-0 opacity-70" />
        <div className="container-x relative py-12">
          <p className="text-sm text-ink-400">
            <Link to="/" className="hover:text-white">Home</Link> /{" "}
            <Link to="/catalog" className="hover:text-white">Catalog</Link>
            {category && <> / <span className="text-brand-300">{category.name}</span></>}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-ink-300">
            {category?.description || "Explore project-based courses across development, data, AI and more."}
          </p>
          <form onSubmit={onSearch} className="mt-6 flex max-w-xl gap-2">
            <label className="relative flex-1">
              <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by topic, skill or course name"
                className="input pl-11"
              />
            </label>
            <button className="btn-primary">Search</button>
          </form>
        </div>
      </section>

      <div className="container-x py-8">
        {/* Category pills */}
        <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-2">
          <button
            onClick={() => navigate(`/catalog${params.toString() ? `?${params}` : ""}`)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-sm transition",
              !catalogName ? "border-brand-400 bg-brand-500/15 text-white" : "border-ink-700 text-ink-300 hover:text-white"
            )}
          >
            All
          </button>
          {(categories || []).map((c) => (
            <button
              key={c._id}
              onClick={() => navigate(`/catalog/${slugify(c.name)}${params.toString() ? `?${params}` : ""}`)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-sm transition",
                category?._id === c._id
                  ? "border-brand-400 bg-brand-500/15 text-white"
                  : "border-ink-700 text-ink-300 hover:text-white"
              )}
            >
              {c.name} <span className="ml-1 text-xs text-ink-500">{c.courseCount}</span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <select value={sort} onChange={(e) => update("sort", e.target.value)} className="input w-auto py-2 text-sm">
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <select value={level} onChange={(e) => update("level", e.target.value)} className="input w-auto py-2 text-sm">
            <option value="">Any level</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select value={price} onChange={(e) => update("price", e.target.value)} className="input w-auto py-2 text-sm">
            <option value="">Any price</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          {hasFilters && (
            <button onClick={() => setParams({}, { replace: true })} className="btn-ghost btn-sm">
              <FiX /> Clear filters
            </button>
          )}
          {!state.loading && !state.error && (
            <span className="ml-auto text-sm text-ink-400">
              {state.courses.length} course{state.courses.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {catError && !categories ? (
          <ErrorState message={catError} onRetry={() => setReload((r) => r + 1)} />
        ) : unknownCategory ? (
          <EmptyState
            title="Category not found"
            description="This category doesn't exist anymore."
            action={<Link to="/catalog" className="btn-primary">Browse all courses</Link>}
          />
        ) : state.loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <CourseCardSkeleton key={i} />)}
          </div>
        ) : state.error ? (
          <ErrorState message={state.error} onRetry={() => setReload((r) => r + 1)} />
        ) : state.courses.length === 0 ? (
          <EmptyState
            icon={FiSearch}
            title="No courses match yet"
            description={
              hasFilters
                ? "Try a different search or clear the filters."
                : "No published courses in this category yet. Check back soon!"
            }
            action={
              <Link to="/catalog" className="btn-secondary" onClick={() => setParams({})}>
                See all courses
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {state.courses.map((c) => <CourseCard key={c._id} course={c} />)}
          </div>
        )}
      </div>
      <Footer />
    </>
  )
}
