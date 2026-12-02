import { useAuth } from '../store/auth'

export default function Can({ perm, children, fallback = null }) {
  const can = useAuth((s) => s.can)
  return can(perm) ? children : fallback
}