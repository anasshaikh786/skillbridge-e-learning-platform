import { FiCompass, FiCpu, FiHeart, FiUsers } from "react-icons/fi"
import { Link } from "react-router-dom"

import Banner1 from "../assets/Images/aboutus1.webp"
import Banner2 from "../assets/Images/aboutus2.webp"
import Banner3 from "../assets/Images/aboutus3.webp"
import FoundingStory from "../assets/Images/FoundingStory.png"
import Footer from "../components/Common/Footer"

const values = [
  [FiCompass, "Practical first", "Every course is built around projects you'd actually ship at work."],
  [FiCpu, "AI as a study partner", "AI should explain, quiz and guide, grounded in the course, never replacing the teacher."],
  [FiUsers, "Learners & teachers", "Instructors own their content; learners get a focused, distraction-free experience."],
  [FiHeart, "Accessible", "Free courses, fair pricing and a platform that works on any device."],
]

export default function About() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="aurora pointer-events-none absolute inset-0" />
        <div className="container-x relative py-20 text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-300">About SkillBridge</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Bridging the gap between <span className="gradient-text">learning and doing</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-ink-300">
            SkillBridge is an ed-tech platform where instructors publish hands-on courses and learners
            study with an AI tutor that understands the material they're working through.
          </p>
          <div className="mt-14 grid grid-cols-3 gap-3 sm:gap-5">
            {[Banner1, Banner2, Banner3].map((src, i) => (
              <img
                key={i}
                src={src}
                alt=""
                className="aspect-[4/3] w-full rounded-2xl border border-ink-700 object-cover"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid items-center gap-12 py-20 lg:grid-cols-2">
        <div>
          <h2 className="section-title">Why we built it</h2>
          <p className="mt-5 leading-7 text-ink-300">
            Online courses are everywhere, but learners still get stuck alone at 11pm on a concept
            the video glossed over. Forums are slow; generic chatbots don't know what your
            instructor actually taught.
          </p>
          <p className="mt-4 leading-7 text-ink-300">
            So every SkillBridge course comes with a tutor that retrieves answers from that
            course's lectures and notes, cites them, and turns any lecture into a practice quiz.
            Instructors get an AI writing assistant to plan and describe their courses faster.
          </p>
        </div>
        <img src={FoundingStory} alt="" className="w-full rounded-3xl border border-ink-700 shadow-glow" />
      </section>

      <section className="container-x py-12">
        <h2 className="section-title mb-10 text-center">What we believe</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(([Icon, title, text]) => (
            <div key={title} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-500/15 text-xl text-brand-300">
                <Icon />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-300">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x py-16">
        <div className="card flex flex-col items-center gap-6 p-10 text-center sm:flex-row sm:text-left">
          <div className="flex-1">
            <h2 className="text-2xl font-bold">Have a question or an idea?</h2>
            <p className="mt-2 text-ink-300">We'd love to hear from learners and instructors alike.</p>
          </div>
          <Link to="/contact" className="btn-primary btn-lg">Contact us</Link>
        </div>
      </section>
      <Footer />
    </>
  )
}
