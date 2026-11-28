import { useSelector } from "react-redux"
import { Outlet } from "react-router-dom"

import Sidebar from "../components/core/Dashboard/Sidebar"
import { PageLoader } from "../components/ui"

export default function Dashboard() {
  const { user } = useSelector((state) => state.profile)

  // The user is cached locally, so this only shows on the very first login
  if (!user) return <PageLoader label="Loading your account…" />

  return (
    <div className="container-x flex flex-col gap-6 py-6 lg:flex-row lg:gap-10 lg:py-10">
      <Sidebar />
      <div className="min-w-0 flex-1 animate-fade-up">
        <Outlet />
      </div>
    </div>
  )
}
