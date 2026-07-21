import { Navigate } from "react-router-dom"

export default function ProtectedRoute({ children }) {
  const hasToken = !!localStorage.getItem("artch.access_token")
  if (!hasToken) return <Navigate to="/" replace />
  return children
}
