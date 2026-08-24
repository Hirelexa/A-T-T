import { Navigate } from "react-router-dom"
import { isAdmin } from "../lib/api"

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const hasToken = !!localStorage.getItem("artch.access_token")
  if (!hasToken) return <Navigate to="/" replace />
  if (requireAdmin && !isAdmin()) return <Navigate to="/dashboard" replace />
  return children
}
