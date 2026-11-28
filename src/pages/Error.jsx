import { Link } from "react-router-dom"

export default function Error() {
  return (
    <div className="relative grid min-h-[70vh] place-items-center overflow-hidden px-4">
      <div className="aurora pointer-events-none absolute inset-0" />
      <div className="relative text-center">
        <p className="gradient-text font-display text-8xl font-extrabold">404</p>
        <h1 className="mt-4 text-2xl font-bold">This page took a wrong turn</h1>
        <p className="mt-2 text-ink-300">The page you're looking for doesn't exist or was moved.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn-primary">Go home</Link>
          <Link to="/catalog" className="btn-secondary">Browse courses</Link>
        </div>
      </div>
    </div>
  )
}
