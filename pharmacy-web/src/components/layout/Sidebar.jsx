import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronRight, ChevronDown, Plus } from 'lucide-react'
import { menu } from '../../config/menu'
import { useAuth } from '../../store/auth'

export default function Sidebar({ collapsed }) {
  const can = useAuth((s) => s.can)
  const { pathname } = useLocation()
  const [openKey, setOpenKey] = useState(null)

  const items = menu
    .filter((m) => can(m.perm))
    .map((m) => (m.children ? { ...m, children: m.children.filter((c) => can(c.perm)) } : m))
    .filter((m) => !m.children || m.children.length > 0)

  return (
    <aside className={`bg-[#08A65A] text-white h-screen flex flex-col transition-all ${collapsed ? 'w-20' : 'w-64'}`}>
      <div className="flex items-center gap-3 px-4 py-5">
        <img src="/Logo.png" alt="DK Pharmacy" className="w-10 h-10 rounded-xl object-contain" />
          {!collapsed && (
          <div>
            <div className="font-bold leading-tight">DK Pharmacy</div>
            <div className="text-xs text-[#BBF7D0]">ERP System</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {items.map((m) => {
          const Icon = m.icon
          const childActive = m.children?.some((c) => pathname.startsWith(c.path))
          const open = openKey === m.label || childActive

          if (!m.children) {
            return (
              <NavLink key={m.label} to={m.path} end={m.path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${
                    isActive ? 'bg-[#0DBF70]' : 'hover:bg-white/10 text-[#DCFCE7]'}`}>
                <Icon size={20} />
                {!collapsed && <span>{m.label}</span>}
              </NavLink>
            )
          }

          return (
            <div key={m.label}>
              <button onClick={() => setOpenKey(open ? null : m.label)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hover:bg-white/10 ${
                  childActive ? 'bg-white/10' : 'text-[#DCFCE7]'}`}>
                <Icon size={20} />
                {!collapsed && (<>
                  <span className="flex-1 text-left">{m.label}</span>
                  {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>)}
              </button>
              {open && !collapsed && (
                <div className="ml-9 mt-1 space-y-1">
                  {m.children.map((c) => (
                    <NavLink key={c.path} to={c.path} end
                      className={({ isActive }) =>
                        `block px-3 py-2 rounded-lg text-sm ${
                          isActive ? 'bg-[#0DBF70]' : 'text-[#BBF7D0] hover:bg-white/10'}`}>
                      {c.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="m-3 p-3 rounded-xl bg-white/10 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-600" />
          <span>Online</span>
        </div>
        {!collapsed && <div className="text-blue-200 mt-1">v1.0.0</div>}
      </div>
    </aside>
  )
}