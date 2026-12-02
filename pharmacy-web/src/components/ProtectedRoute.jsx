import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../store/auth'

export default function ProtectedRoute({ permission }) {
  const { user, loading, can } = useAuth()
  if (loading) return <div className="p-8">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (permission && !can(permission)) {
    return <div className="p-8 text-red-600 font-medium">You do not have permission to open this page.</div>
  }
  return <Outlet />
}