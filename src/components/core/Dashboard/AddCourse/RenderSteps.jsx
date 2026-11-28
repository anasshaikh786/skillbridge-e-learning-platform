import { FiCheck } from "react-icons/fi"
import { useSelector } from "react-redux"

import { cn } from "../../../ui"
import CourseBuilderForm from "./CourseBuilder/CourseBuilderForm"
import CourseInformationForm from "./CourseInformation/CourseInformationForm"
import PublishCourse from "./PublishCourse"

const STEPS = ["Course details", "Curriculum", "Publish"]

export default function RenderSteps() {
  const { step } = useSelector((state) => state.course)

  return (
    <>
      <ol className="mb-8 flex items-center">
        {STEPS.map((label, i) => {
          const n = i + 1
          const done = step > n
          const active = step === n
          return (
            <li key={label} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full border text-sm font-semibold transition",
                    done && "border-mint-400 bg-mint-400/15 text-mint-400",
                    active && "border-brand-400 bg-brand-500 text-white shadow-glow",
                    !done && !active && "border-ink-600 text-ink-400"
                  )}
                >
                  {done ? <FiCheck /> : n}
                </span>
                <span className={cn("hidden text-sm sm:block", active ? "font-semibold text-white" : "text-ink-400")}>
                  {label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <span className={cn("mx-3 h-px flex-1", done ? "bg-mint-400/50" : "bg-ink-700")} />
              )}
            </li>
          )
        })}
      </ol>
      {step === 1 && <CourseInformationForm />}
      {step === 2 && <CourseBuilderForm />}
      {step === 3 && <PublishCourse />}
    </>
  )
}
