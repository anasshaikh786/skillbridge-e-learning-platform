import { useCallback, useEffect, useState } from "react"
import {
  FiArrowRight,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiCheckCircle,
  FiCode,
  FiMessageCircle,
  FiPlayCircle,
  FiZap,
} from "react-icons/fi"
import { HiSparkles } from "react-icons/hi2"
import { Link } from "react-router-dom"

import CourseCard, { CourseCardSkeleton } from "../components/Common/CourseCard"
import Footer from "../components/Common/Footer"
import { EmptyState, ErrorState, RatingStars } from "../components/ui"
import { apiConnector, errorMessage } from "../services/apiConnector"
import { ratingsEndpoints } from "../services/apis"
import { fetchCourseCategories, getAllCourses } from "../services/operations/courseDetailsAPI"
import { slugify } from "../utils/slug"

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-500/30 to-aqua-500/20 blur-3xl" />
      <div className="card relative overflow-hidden bg-ink-900/90">
        <div className="flex items-center gap-2 border-b border-ink-700 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-rose-400/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-mint-400/80" />
          <span className="ml-3 text-xs text-ink-400">Lecture 4 · useEffect without the bugs</span>
        </div>
        <div className="grid gap-0 sm:grid-cols-[1.2fr_1fr]">
          <pre className="overflow-hidden p-4 font-mono text-[12px] leading-6 text-ink-200">
{`useEffect(() => {
  const ctrl = new AbortController()
  fetch(url, { signal: ctrl.signal })
    .then(r => r.json())
    .then(setData)
  `}<span className="text-aqua-300">{`return () => ctrl.abort()`}</span>{`
}, [url])`}
          </pre>
          <div className="space-y-3 border-t border-ink-700 bg-ink-850/80 p-4 sm:border-l sm:border-t-0">
            <div className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-brand-500 px-3 py-2 text-xs text-white">
              Why return a function here?
            </div>
            <div className="flex gap-2">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-aqua-500 text-[10px] text-white">
                <HiSparkles />
              </span>
              <p className="rounded-2xl rounded-tl-md border border-ink-700 bg-ink-800 px-3 py-2 text-xs leading-5 text-ink-200">
                That's the <b className="text-white">cleanup</b>. React runs it before the next effect, so a stale
                request can't overwrite new data{" "}
                <span className="rounded bg-brand-500/25 px-1 text-[10px] font-semibold text-brand-200">1</span>
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="card absolute -bottom-6 -left-4 hidden animate-float items-center gap-3 bg-ink-850 px-4 py-3 sm:flex">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-mint-400/15 text-mint-400">
          <FiCheckCircle />
        </span>
        <div>
          <p className="text-xs text-ink-400">Quiz score</p>
          <p className="text-sm font-bold text-white">5 / 5 correct</p>
        </div>
      </div>
    </div>
  )
}

const features = [
  {
    Icon: HiSparkles,
    title: "AI tutor in every course",
    text: "Ask questions while you watch. Answers come from the course's own lectures and notes, with citations back to the exact lesson.",
  },
  {
    Icon: FiZap,
    title: "Instant practice quizzes",
    text: "Generate a fresh 5-question quiz for any lecture in seconds and get explanations for every answer.",
  },
  {
    Icon: FiMessageCircle,
    title: "AI course advisor",
    text: "Not sure where to start? Describe your goal and get a personalised learning path from our catalog.",
  },
  {
    Icon: FiBarChart2,
    title: "Progress that sticks",
    text: "Pick up exactly where you left off, with progress tracked lecture by lecture across devices.",
  },
]

function useAsync(fn) {
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const run = useCallback(async () => {
    setState({ loading: true, data: null, error: null })
    try {
      setState({ loading: false, data: await fn(), error: null })
    } catch (error) {
      setState({ loading: false, data: null, error: errorMessage(error) })
    }
  }, [fn])
  useEffect(() => {
    run()
  }, [run])
  return { ...state, retry: run }
}

const loadFeatured = () => getAllCourses({ sort: "popular" })
const loadReviews = async () =>
  (await apiConnector("GET", ratingsEndpoints.REVIEWS_DETAILS_API)).data.data || []

export default function Home() {
  const courses = useAsync(loadFeatured)
  const reviews = useAsync(loadReviews)
  const [categories, setCategories] = useState([])

  useEffect(() => {
    fetchCourseCategories().then(setCategories).catch(() => {})
  }, [])

  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative -mt-16 overflow-hidden pt-16">
        <div className="aurora pointer-events-none absolute inset-0" />
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="container-x relative grid items-center gap-14 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <Link
              to="/signup?role=instructor"
              className="chip border-brand-500/30 bg-brand-500/10 py-1 text-brand-200 transition hover:bg-brand-500/20"
            >
              <HiSparkles /> Now with an AI tutor in every course <FiArrowRight />
            </Link>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
              Learn to build.
              <br />
              <span className="gradient-text">With an AI that knows your course.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-ink-300">
              Project-based tech courses from practitioners, plus a study partner that answers
              your questions from the lectures, quizzes you, and helps you plan what's next.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/catalog" className="btn-primary btn-lg">
                Explore courses <FiArrowRight />
              </Link>
              <Link to="/signup?role=instructor" className="btn-secondary btn-lg">
                Teach on SkillBridge
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-300">
              {[
                [FiPlayCircle, "Learn at your own pace"],
                [FiCode, "Hands-on projects"],
                [FiAward, "Expert instructors"],
              ].map(([Icon, text]) => (
                <span key={text} className="inline-flex items-center gap-2">
                  <Icon className="text-aqua-400" /> {text}
                </span>
              ))}
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="container-x py-8">
          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((c) => (
              <Link
                key={c._id}
                to={`/catalog/${slugify(c.name)}`}
                className="rounded-full border border-ink-700 bg-ink-900/60 px-4 py-2 text-sm text-ink-200 transition hover:border-brand-500/50 hover:text-white"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured courses */}
      <section className="container-x py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-300">Popular now</p>
            <h2 className="section-title mt-2">Courses learners love</h2>
          </div>
          <Link to="/catalog" className="btn-ghost hidden sm:inline-flex">
            View all <FiArrowRight />
          </Link>
        </div>
        {courses.loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <CourseCardSkeleton key={i} />
            ))}
          </div>
        ) : courses.error ? (
          <ErrorState message={courses.error} onRetry={courses.retry} />
        ) : courses.data?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {courses.data.slice(0, 8).map((c) => (
              <CourseCard key={c._id} course={c} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FiBookOpen}
            title="The first courses are on their way"
            description="Instructors are preparing content. Want to be one of them?"
            action={<Link to="/signup?role=instructor" className="btn-primary">Become an instructor</Link>}
          />
        )}
      </section>

      {/* AI features */}
      <section className="relative py-20">
        <div className="aurora pointer-events-none absolute inset-0 opacity-60" />
        <div className="container-x relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-aqua-300">Learn smarter</p>
            <h2 className="section-title mt-2">AI that's grounded in your course, not the whole internet</h2>
            <p className="mt-4 text-ink-300">
              Our tutor uses retrieval-augmented generation: it searches the course you're taking and
              answers from it, with citations to the exact lecture.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ Icon, title, text }) => (
              <div key={title} className="card p-6 transition hover:-translate-y-1 hover:border-brand-500/40">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500/25 to-aqua-500/20 text-xl text-brand-200">
                  <Icon />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-x py-16">
        <div className="grid gap-10 lg:grid-cols-3">
          {[
            ["01", "Pick a path", "Browse by category or ask the AI advisor what to learn for your goal."],
            ["02", "Learn by doing", "Watch focused lectures, read the notes, and ask the tutor when you're stuck."],
            ["03", "Prove it", "Test yourself with AI quizzes, finish the course and leave a review."],
          ].map(([n, t, d]) => (
            <div key={n} className="relative pl-14">
              <span className="absolute left-0 top-0 font-display text-4xl font-extrabold text-ink-700">{n}</span>
              <h3 className="text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-300">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews (real data only) */}
      {reviews.data?.length > 0 && (
        <section className="container-x py-16">
          <h2 className="section-title mb-8 text-center">What learners say</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.data.slice(0, 6).map((r) => (
              <figure key={r._id} className="card flex flex-col gap-4 p-6">
                <RatingStars rating={r.rating} />
                <blockquote className="flex-1 text-sm leading-6 text-ink-200">“{r.review}”</blockquote>
                <figcaption className="flex items-center gap-3">
                  <img
                    src={
                      r.user?.image ||
                      `https://api.dicebear.com/7.x/initials/svg?backgroundColor=7262f5&seed=${r.user?.firstName}`
                    }
                    alt=""
                    className="h-9 w-9 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {r.user?.firstName} {r.user?.lastName}
                    </p>
                    <p className="text-xs text-ink-400">{r.course?.courseName}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-x py-16">
        <div className="relative overflow-hidden rounded-3xl border border-brand-500/30 bg-gradient-to-br from-brand-600/40 via-ink-850 to-aqua-600/20 px-8 py-14 text-center">
          <div className="grid-bg pointer-events-none absolute inset-0" />
          <h2 className="relative text-3xl font-extrabold sm:text-4xl">Share what you know.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-ink-200">
            Create a course in minutes. Our AI assistant drafts your description, outcomes and
            curriculum outline, and you stay in control.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/signup?role=instructor" className="btn-primary btn-lg">
              Start teaching <FiArrowRight />
            </Link>
            <Link to="/about" className="btn-secondary btn-lg">
              Learn more
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
