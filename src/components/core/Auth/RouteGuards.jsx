import { useSelector } from "react-redux"
import { Navigate, useLocation } from "react-router-dom"

import { ACCOUNT_TYPE } from "../../../utils/constants"

export const homeFor = (user) =>
  user?.accountType === ACCOUNT_TYPE.INSTRUCTOR
    ? "/dashboard/instructor"
    : "/dashboard/enrolled-courses"

// Only for logged-out users (login, signup, OTP...)
export function OpenRoute({ children }) {
  const { token } = useSelector((state) => state.auth)
  const { user } = useSelector((state) => state.profile)
  return token ? <Navigate to={homeFor(user)} replace /> : children
}

// Requires login; remembers where the user was going
export function PrivateRoute({ children }) {
  const { token } = useSelector((state) => state.auth)
  const location = useLocation()
  if (!token) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }
  return children
}

// Requires a specific account type. Routes are always registered, so a page
// refresh never 404s; the wrong role is redirected to its own dashboard.
export function RoleRoute({ role, children }) {
  const { user } = useSelector((state) => state.profile)
  if (!user) return null
  const roles = Array.isArray(role) ? role : [role]
  return roles.includes(user.accountType) ? children : <Navigate to={homeFor(user)} replace />
}
