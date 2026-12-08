import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'


export default function AppLayout() {
  const user = useAuth((s) => s.user)
  const { branchId, setBranch } = useBranch()
  const [collapsed, setCollapsed] = useState(false)
  const fetchMe = useAuth((s) => s.fetchMe)
  
  useEffect(() => {
    window.addEventListener('focus', fetchMe)    // වෙන කෙනෙක් අලුත් location එකක් හැදුවොත්, window එකට ආයෙත් එනකොට selector එක refresh වෙනවා
    return () => window.removeEventListener('focus', fetchMe)
  }, [])

  useEffect(() => {
    if (!user) return
    const ids = user.branches.map((b) => b.id)
    if (!ids.includes(branchId)) {
      const next = ids.includes(user.default_branch_id) ? user.default_branch_id : ids[0]
      if (next) setBranch(next)
    }
  }, [user])

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar collapsed={collapsed} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onToggle={() => setCollapsed(!collapsed)} />
        <main className="flex-1 overflow-y-auto"><Outlet /></main>
      </div>
    </div>
  )
}