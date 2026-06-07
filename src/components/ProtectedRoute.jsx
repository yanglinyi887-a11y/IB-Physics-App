import { Navigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth.jsx"

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-700 border-t-blue-500 rounded-full animate-spin mb-4" />
        <p className="text-zinc-500 text-sm">Loading...</p>
      </div>
    )
  }

  if (!user) return <Navigate to="/auth" replace />
  return children
}
