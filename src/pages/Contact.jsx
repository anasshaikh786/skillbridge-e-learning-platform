import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "react-hot-toast"
import { FiMail, FiMapPin, FiMessageSquare } from "react-icons/fi"

import Footer from "../components/Common/Footer"
import { cn, InlineSpinner } from "../components/ui"
import { apiConnector, errorMessage } from "../services/apiConnector"
import { contactusEndpoint } from "../services/apis"

export default function Contact() {
  const [loading, setLoading] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const res = await apiConnector("POST", contactusEndpoint.CONTACT_US_API, data)
      if (!res.data.success) throw new Error(res.data.message)
      toast.success("Message sent! We'll get back to you soon.")
      reset()
    } catch (error) {
      toast.error(errorMessage(error, "Could not send message"))
    }
    setLoading(false)
  }

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="aurora pointer-events-none absolute inset-0 opacity-70" />
        <div className="container-x relative grid gap-10 py-16 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h1 className="text-4xl font-extrabold">Get in touch</h1>
            <p className="mt-4 text-ink-300">
              Questions about a course, teaching on SkillBridge, or partnerships? Send us a message.
            </p>
            <div className="mt-8 space-y-4">
              {[
                [FiMessageSquare, "Chat", "Use the AI advisor (bottom-right) for course questions"],
                [FiMail, "Email", "Use the form. You'll get a confirmation copy by email"],
                [FiMapPin, "Based in", "India · fully remote"],
              ].map(([Icon, title, text]) => (
                <div key={title} className="card flex items-start gap-4 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300">
                    <Icon />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="text-sm text-ink-300">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6 sm:p-8">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="firstname">First name</label>
                <input id="firstname" className={cn("input", errors.firstname && "input-error")} {...register("firstname", { required: true })} />
              </div>
              <div>
                <label className="label" htmlFor="lastname">Last name</label>
                <input id="lastname" className="input" {...register("lastname")} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className={cn("input", errors.email && "input-error")}
                {...register("email", { required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ })}
              />
              {errors.email && <p className="field-error">Enter a valid email</p>}
            </div>
            <div>
              <label className="label" htmlFor="phoneNo">Phone (optional)</label>
              <input id="phoneNo" className="input" {...register("phoneNo")} />
            </div>
            <div>
              <label className="label" htmlFor="message">Message</label>
              <textarea
                id="message"
                rows={6}
                className={cn("input resize-y", errors.message && "input-error")}
                {...register("message", { required: true, minLength: 10 })}
              />
              {errors.message && <p className="field-error">Please write at least a short message</p>}
            </div>
            <button disabled={loading} className="btn-primary w-full py-3">
              {loading ? <InlineSpinner /> : "Send message"}
            </button>
          </form>
        </div>
      </section>
      <Footer />
    </>
  )
}
