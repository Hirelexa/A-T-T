import { Navigate } from "react-router-dom"
import { authApi, isAdmin, isStaff } from "../lib/api"

// Admin panel pages need an Admin Portal login: Master User (admin) or Staff
// User (staff / legacy manager). requireAdmin = Master User only.
export default function ProtectedRoute({ children, requireAdmin = false }) {
  const hasToken = !!localStorage.getItem("artch.access_token")
  if (!hasToken) return <Navigate to="/" replace />
  if (!isStaff()) {
    // A customer / guide / supplier session (or one saved before roles were
    // checked) never reaches the panel: drop it and go back to the login.
    authApi.clearTokens()
    return <Navigate to="/" replace />
  }
  if (requireAdmin && !isAdmin()) return <Navigate to="/dashboard" replace />
  return children
}
