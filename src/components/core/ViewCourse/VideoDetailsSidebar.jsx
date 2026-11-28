import { useEffect, useState } from "react"
import { FiCheckCircle, FiChevronDown, FiPlayCircle } from "react-icons/fi"
import { useSelector } from "react-redux"
import { Link, useParams } from "react-router-dom"

import { cn } from "../../ui"

const fmt = (sec) => {
  const s = parseInt(sec) || 0
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

export default function VideoDetailsSidebar() {
  const { courseId, sectionId, subSectionId } = useParams()
  const { courseSectionData, completedLectures } = useSelector((state) => state.viewCourse)
  const [open, setOpen] = useState(() => new Set([sectionId]))

  // Keep the active section expanded as the learner moves through lectures
  useEffect(() => {
    setOpen((prev) => new Set(prev).add(sectionId))
  }, [sectionId])

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  return (
    <nav className="h-full overflow-y-auto pb-6" aria-label="Course content">
      {courseSectionData.map((section, i) => {
        const done = section.subSection.filter((l) => completedLectures.includes(l._id)).length
        return (
          <div key={section._id} className="border-b border-ink-800">
            <button
              onClick={() => toggle(section._id)}
              className="flex w-full items-start gap-2 px-4 py-3 text-left hover:bg-ink-850"
            >
              <FiChevronDown className={cn("mt-1 shrink-0 text-ink-400 transition", open.has(section._id) && "rotate-180")} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white">
                  {i + 1}. {section.sectionName}
                </p>
                <p className="text-[11px] text-ink-400">
                  {done}/{section.subSection.length} complete
                </p>
              </div>
            </button>
            {open.has(section._id) && (
              <ul className="pb-2">
                {section.subSection.map((lec) => {
                  const active = lec._id === subSectionId
                  const complete = completedLectures.includes(lec._id)
                  return (
                    <li key={lec._id}>
                      <Link
                        to={`/view-course/${courseId}/section/${section._id}/sub-section/${lec._id}`}
                        className={cn(
                          "flex items-start gap-3 px-4 py-2.5 pl-10 text-sm transition",
                          active ? "bg-brand-500/15 text-white shadow-[inset_2px_0_0_0] shadow-brand-400" : "text-ink-300 hover:bg-ink-850 hover:text-white"
                        )}
                      >
                        {complete ? (
                          <FiCheckCircle className="mt-0.5 shrink-0 text-mint-400" />
                        ) : (
                          <FiPlayCircle className={cn("mt-0.5 shrink-0", active ? "text-brand-300" : "text-ink-500")} />
                        )}
                        <span className="flex-1">{lec.title}</span>
                        <span className="text-[11px] text-ink-500">{fmt(lec.timeDuration)}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </nav>
  )
}
