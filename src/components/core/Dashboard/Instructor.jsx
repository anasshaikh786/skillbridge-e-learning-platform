import { useCallback, useEffect, useMemo, useState } from "react"
import { BarElement, CategoryScale, Chart, LinearScale, Tooltip } from "chart.js"
import { Bar } from "react-chartjs-2"
import { FiBookOpen, FiDollarSign, FiPlus, FiStar, FiUsers } from "react-icons/fi"
import { useSelector } from "react-redux"
import { Link } from "react-router-dom"

import { errorMessage } from "../../../services/apiConnector"
import { getInstructorData } from "../../../services/operations/profileAPI"
import { cn, EmptyState, ErrorState, formatPrice, PageHeader } from "../../ui"

Chart.register(CategoryScale, LinearScale, BarElement, Tooltip)

function Stat({ Icon, label, value, accent }) {
  return (
    <div className="card p-5">
      <span className={cn("grid h-10 w-10 place-items-center rounded-xl text-lg", accent)}>
        <Icon />
      </span>
      <p className="mt-4 text-xs uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-white">{value}</p>
    </div>
  )
}

const truncate = (s, n = 18) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export default function Instructor() {
  const { user } = useSelector((state) => state.profile)
  const [state, setState] = useState({ loading: true, courses: [], error: null })
  const [metric, setMetric] = useState("students")

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      setState({ loading: false, courses: await getInstructorData(), error: null })
    } catch (e) {
      setState({ loading: false, courses: [], error: errorMessage(e) })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const { courses } = state
  const totals = useMemo(() => {
    const students = courses.reduce((s, c) => s + c.totalStudentsEnrolled, 0)
    const revenue = courses.reduce((s, c) => s + c.totalAmountGenerated, 0)
    const rated = courses.filter((c) => c.reviewCount)
    const rating = rated.length
      ? (rated.reduce((s, c) => s + c.avgRating * c.reviewCount, 0) / rated.reduce((s, c) => s + c.reviewCount, 0)).toFixed(1)
      : "—"
    return { students, revenue, rating }
  }, [courses])

  const chartData = {
    labels: courses.map((c) => truncate(c.courseName)),
    datasets: [
      {
        data: courses.map((c) => (metric === "students" ? c.totalStudentsEnrolled : c.totalAmountGenerated)),
        backgroundColor: metric === "students" ? "rgba(139,123,255,.75)" : "rgba(61,216,236,.7)",
        borderRadius: 8,
        maxBarThickness: 48,
      },
    ],
  }
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title: (items) => courses[items[0].dataIndex]?.courseName,
          label: (item) => (metric === "students" ? `${item.raw} students` : formatPrice(item.raw)),
        },
      },
    },
    scales: {
      x: { ticks: { color: "#8A92B4" }, grid: { display: false } },
      y: { beginAtZero: true, ticks: { color: "#8A92B4", precision: 0 }, grid: { color: "rgba(255,255,255,.05)" } },
    },
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hi, ${user?.firstName} 👋`}
        subtitle="Here's how your courses are doing."
        actions={
          <Link to="/dashboard/add-course" className="btn-primary">
            <FiPlus /> New course
          </Link>
        }
      />

      {state.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
      ) : state.error ? (
        <ErrorState message={state.error} onRetry={load} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={FiBookOpen}
          title="Create your first course"
          description="Our AI assistant can draft your course description and outline from a title. You'll be live in minutes."
          action={<Link to="/dashboard/add-course" className="btn-primary"><FiPlus /> Create a course</Link>}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat Icon={FiBookOpen} label="Courses" value={courses.length} accent="bg-brand-500/15 text-brand-300" />
            <Stat Icon={FiUsers} label="Students" value={totals.students} accent="bg-aqua-500/15 text-aqua-300" />
            <Stat Icon={FiDollarSign} label="Revenue" value={formatPrice(totals.revenue)} accent="bg-mint-400/15 text-mint-400" />
            <Stat Icon={FiStar} label="Avg rating" value={totals.rating} accent="bg-amber-400/15 text-amber-400" />
          </div>

          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold">Insights</h3>
              <div className="flex rounded-xl border border-ink-700 p-1 text-xs">
                {[
                  ["students", "Students"],
                  ["revenue", "Revenue"],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    onClick={() => setMetric(k)}
                    className={cn("rounded-lg px-3 py-1.5", metric === k ? "bg-ink-700 text-white" : "text-ink-400")}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72">
              <Bar data={chartData} options={chartOptions} />
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4">
              <h3 className="font-semibold">Your courses</h3>
              <Link to="/dashboard/my-courses" className="text-sm text-aqua-300 hover:underline">Manage all</Link>
            </div>
            <ul className="divide-y divide-ink-800">
              {courses.slice(0, 5).map((c) => (
                <li key={c._id} className="flex items-center gap-4 px-6 py-3">
                  {c.thumbnail && <img src={c.thumbnail} alt="" className="h-11 w-16 rounded-lg object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{c.courseName}</p>
                    <p className="text-xs text-ink-400">
                      {c.totalStudentsEnrolled} students · {c.reviewCount ? `★ ${c.avgRating}` : "no reviews yet"}
                    </p>
                  </div>
                  <span className={cn("chip", c.status === "Published" ? "border-mint-400/30 text-mint-400" : "border-amber-400/30 text-amber-400")}>
                    {c.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
