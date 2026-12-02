import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Search, Bell, ChevronDown, Building2, LogOut } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

const ago = (d) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}

export default function Topbar({ onToggle }) {
  const { user, logout } = useAuth()
  const { branchId, setBranch } = useBranch()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [notes, setNotes] = useState({ unread: 0, items: [] })

  const loadNotes = () => api.get('/notifications').then((r) => setNotes(r.data)).catch(() => {})

  // තත්පර 30කට සැරයක් අලුත් notifications බලනවා
  useEffect(() => {
    if (!branchId) return
    loadNotes()
    const t = setInterval(loadNotes, 30000)
    return () => clearInterval(t)
  }, [branchId])

  useEffect(() => {
    document.title = notes.unread ? `(${notes.unread}) DK Pharmacy ERP` : 'DK Pharmacy ERP'
  }, [notes.unread])

  function changeBranch(e) {
    setBranch(Number(e.target.value))
    window.location.reload()
  }

  async function doLogout() {
    await logout()
    navigate('/login')
  }

  function openNote(n) {
    setBellOpen(false)
    api.post(`/notifications/${n.id}/read`).finally(loadNotes)
    if (n.url) navigate(n.url)
  }
  const readAll = () => api.post('/notifications/read-all').finally(loadNotes)

  return (
    <header className="h-16 bg-white border-b flex items-center gap-4 px-4">
      <button onClick={onToggle} className="p-2 rounded-lg hover:bg-slate-100"><Menu size={20} /></button>

      <div className="flex items-center gap-2 bg-[#F0FDF4] rounded-xl px-3 py-2">
        <Building2 size={18} className="text-[#08A65A]" />
        <select value={branchId || ''} onChange={changeBranch}
                className="bg-transparent text-sm font-medium outline-none">
          {user.branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}{b.type === 'warehouse' ? ' (Warehouse)' : ''}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 max-w-xl flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2">
        <Search size={18} className="text-slate-400" />
        <input className="bg-transparent outline-none text-sm w-full" placeholder="Search medicines, customers..." />
      </div>

      <div className="ml-auto flex items-center gap-4">
        {/* Notifications */}
        <div className="relative">
          <button onClick={() => { setBellOpen(!bellOpen); setMenuOpen(false); loadNotes() }}
                  className="relative p-2 rounded-lg hover:bg-slate-100">
            <Bell size={20} />
            {notes.unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                {notes.unread > 99 ? '99+' : notes.unread}
              </span>
            )}
          </button>

          {bellOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setBellOpen(false)} />
              <div className="absolute right-0 mt-2 w-96 max-w-[90vw] bg-white border rounded-xl shadow-lg z-20 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <div className="font-semibold">Notifications</div>
                  {notes.unread > 0 && (
                    <button onClick={readAll} className="text-xs text-blue-600">Mark all as read</button>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notes.items.length === 0 && (
                    <div className="p-8 text-center text-sm text-slate-400">No notifications.</div>
                  )}
                  {notes.items.map((n) => (
                    <button key={n.id} onClick={() => openNote(n)}
                      className={`w-full text-left px-4 py-3 border-b last:border-b-0 hover:bg-slate-50 ${n.read ? '' : 'bg-blue-50/60'}`}>
                      <div className="flex items-start gap-2">
                        {!n.read && <span className="mt-1.5 w-2 h-2 rounded-full bg-[#0DBF70] shrink-0" />}
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{n.title}</div>
                          {n.body && <div className="text-xs text-slate-600 mt-0.5">{n.body}</div>}
                          <div className="text-[11px] text-slate-400 mt-1">{ago(n.created_at)}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button onClick={() => { setMenuOpen(!menuOpen); setBellOpen(false) }} className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#0DBF70] text-white flex items-center justify-center font-semibold">
              {user.name[0]}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-sm font-medium leading-tight">{user.name}</div>
              <div className="text-xs text-slate-500">{user.roles[0]}</div>
            </div>
            <ChevronDown size={16} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-44 bg-white border rounded-xl shadow p-1 z-20">
              <button onClick={doLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-slate-100 text-red-600">
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}