import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import SupportChat from '../SupportChat'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

export default function AppLayout() {
  const user = useAuth((s) => s.user)
  const fetchMe = useAuth((s) => s.fetchMe)
  const { branchId, setBranch } = useBranch()
  const [collapsed, setCollapsed] = useState(false)

  // saved branch එක user ට අයිති නැත්නම් default එකට මාරු කරන්න
  useEffect(() => {
    if (!user) return
    const ids = user.branches.map((b) => b.id)
    if (!ids.includes(branchId)) {
      const next = ids.includes(user.default_branch_id) ? user.default_branch_id : ids[0]
      if (next) setBranch(next)
    }
  }, [user])

  // window එකට ආයෙත් එනකොට user / locations refresh
  useEffect(() => {
    const f = () => fetchMe()
    window.addEventListener('focus', f)
    return () => window.removeEventListener('focus', f)
  }, [])

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar collapsed={collapsed} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onToggle={() => setCollapsed(!collapsed)} />
        <main className="flex-1 overflow-y-auto"><Outlet /></main>
      </div>
      <SupportChat />
    </div>
  )
}