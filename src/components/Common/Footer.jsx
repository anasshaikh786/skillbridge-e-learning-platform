import { FiGithub, FiLinkedin, FiTwitter, FiYoutube } from "react-icons/fi"
import { Link } from "react-router-dom"

import { Logo } from "../ui"

const columns = [
  {
    title: "Learn",
    links: [
      ["All courses", "/catalog"],
      ["Free courses", "/catalog?price=free"],
      ["Top rated", "/catalog?sort=rating"],
      ["Newest", "/catalog?sort=newest"],
    ],
  },
  {
    title: "Teach",
    links: [
      ["Become an instructor", "/signup?role=instructor"],
      ["Instructor dashboard", "/dashboard/instructor"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["Contact", "/contact"],
    ],
  },
]

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-ink-800 bg-ink-950">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-6 text-ink-300">
            Learn in-demand tech skills from practitioners, with an AI tutor that knows
            your course inside out.
          </p>
          <div className="flex gap-2">
            {[FiGithub, FiLinkedin, FiTwitter, FiYoutube].map((Icon, i) => (
              <span
                key={i}
                className="grid h-9 w-9 place-items-center rounded-full border border-ink-700 text-ink-300"
              >
                <Icon />
              </span>
            ))}
          </div>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 text-sm font-semibold text-white">{col.title}</h4>
            <ul className="space-y-2.5">
              {col.links.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-ink-300 transition hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-ink-800">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-ink-400 sm:flex-row">
          <p>© {new Date().getFullYear()} SkillBridge. Built with the MERN stack.</p>
          <p>Made with care for curious learners.</p>
        </div>
      </div>
    </footer>
  )
}
