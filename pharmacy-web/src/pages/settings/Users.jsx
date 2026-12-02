import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X, Search, Eye, EyeOff, RefreshCw } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const EMPTY = {
  name: '', username: '', email: '', phone: '', role: '',
  password: '', password_confirmation: '',
  branch_ids: [], default_branch_id: '', is_active: true,
}

const genPassword = () => {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%'
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => c[n % c.length]).join('')
}

export default function Users() {
  const me = useAuth((s) => s.user)
  const can = useAuth((s) => s.can)

  const [users, setUsers] = useState([])
  const [opts, setOpts] = useState({ roles: [], branches: [] })
  const [tree, setTree] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)

  const load = () => api.get('/users').then((r) => setUsers(r.data))
  useEffect(() => {
    load()
    api.get('/users/options').then((r) => setOpts(r.data)).catch(() => {})
    api.get('/permissions/tree').then((r) => setTree(r.data)).catch(() => {})
  }, [])

  const err = (k) => errors[k]?.[0]
  const Err = ({ k }) => (err(k) ? <span className="text-red-600 text-xs">{err(k)}</span> : null)
  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const isEdit = !!form?.id
  const isSelf = isEdit && form.id === me.id
  const role = opts.roles.find((r) => r.name === form?.role)
  const isAdminRole = form?.role === 'Admin'

  // role එකේ permissions modules අනුව
  const roleModules = role
    ? tree.map((m) => {
        const names = m.groups.flatMap((g) => g.actions.map((a) => a.name))
        return { label: m.label, n: names.filter((x) => role.permissions.includes(x)).length, total: names.length }
      }).filter((m) => m.n > 0)
    : []

  function openEdit(u) {
    setErrors({}); setMsg(''); setShowPw(false)
    setForm({
      ...EMPTY, id: u.id, name: u.name, username: u.username || '', email: u.email,
      phone: u.phone || '', role: u.role || '', branch_ids: u.branches.map((b) => b.id),
      default_branch_id: u.default_branch_id || '', is_active: u.is_active,
    })
  }
  function openNew() { setErrors({}); setMsg(''); setShowPw(false); setForm(EMPTY) }

  function toggleBranch(id) {
    const has = form.branch_ids.includes(id)
    const ids = has ? form.branch_ids.filter((x) => x !== id) : [...form.branch_ids, id]
    setForm({
      ...form, branch_ids: ids,
      default_branch_id: ids.includes(Number(form.default_branch_id)) ? form.default_branch_id : '',
    })
  }

  function fillPassword() {
    const p = genPassword()
    setForm({ ...form, password: p, password_confirmation: p })
    setShowPw(true)
  }

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg(''); setBusy(true)

    const payload = {
      name: form.name, username: form.username, email: form.email, phone: form.phone || null,
      role: form.role, branch_ids: form.branch_ids,
      default_branch_id: form.default_branch_id || null, is_active: form.is_active,
    }
    if (form.password || !isEdit) {
      payload.password = form.password
      payload.password_confirmation = form.password_confirmation
    }

    try {
      if (isEdit) await api.put(`/users/${form.id}`, payload)
      else await api.post('/users', payload)
      if (isEdit && form.id === me.id) useAuth.getState().fetchMe()
      setForm(null); load()
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    } finally {
      setBusy(false)
    }
  }

  async function remove(u) {
    if (!confirm(`Delete user "${u.name}"?`)) return
    try { await api.delete(`/users/${u.id}`); setMsg(''); load() }
    catch (ex) { setMsg(ex.response?.data?.message || 'Error') }
  }

  const q = search.trim().toLowerCase()
  const shown = users.filter((u) =>
    !q || [u.name, u.username, u.email].some((v) => (v || '').toLowerCase().includes(q)))

  const input = 'w-full border rounded-lg p-2 mt-1 disabled:bg-slate-100'

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Users</h1>
          <p className="text-sm text-slate-500">{users.length} users</p>
        </div>
        <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, username, email..."
                 className="outline-none w-64" />
        </div>
        {can('settings.users.create') && (
          <button onClick={openNew}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New User
          </button>
        )}
      </div>
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['User', 'Email', 'Role', 'Locations', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-slate-400">No users.</td></tr>}
            {shown.map((u) => {
              const canTouch = !(u.role === 'Admin' && !me.is_admin)
              return (
                <tr key={u.id} className="border-t">
                  <td className="p-3">
                    <div className="font-medium">{u.name}</div>
                    <div className="text-xs text-slate-500">@{u.username || '-'}</div>
                  </td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      u.role === 'Admin' ? 'bg-violet-100 text-violet-700' : 'bg-blue-100 text-blue-700'}`}>
                      {u.role || '-'}
                    </span>
                  </td>
                  <td className="p-3 text-xs">
                    {u.role === 'Admin' ? 'All locations' : u.branches.map((b) => b.name).join(', ') || '-'}
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      u.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                      {u.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-3 justify-end">
                      {canTouch && can('settings.users.edit') && (
                        <button onClick={() => openEdit(u)} className="text-blue-600"><Pencil size={16} /></button>)}
                      {canTouch && can('settings.users.delete') && u.id !== me.id && (
                        <button onClick={() => remove(u)} className="text-red-500"><Trash2 size={16} /></button>)}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
              <h3 className="font-bold text-lg">{isEdit ? 'Edit User' : 'New User'}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>

            <div className="p-4 space-y-4 text-sm">
              {msg && <div className="bg-red-50 text-red-700 p-2 rounded">{msg}</div>}

              <div className="grid md:grid-cols-2 gap-3">
                <label className="block">Full name *
                  <input className={input} value={form.name} onChange={set('name')} autoFocus />
                  <Err k="name" />
                </label>
                <label className="block">Username *
                  <input className={input} value={form.username} onChange={set('username')} placeholder="kasun" autoComplete="off" />
                  <Err k="username" />
                </label>
                <label className="block">Email *
                  <input className={input} value={form.email} onChange={set('email')} autoComplete="off" />
                  <Err k="email" />
                </label>
                <label className="block">Phone
                  <input className={input} value={form.phone} onChange={set('phone')} />
                </label>
              </div>

              <div className="border rounded-xl p-3 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="font-semibold text-slate-700">{isEdit ? 'Reset password (optional)' : 'Password *'}</div>
                  <button type="button" onClick={fillPassword}
                          className="ml-auto flex items-center gap-1 text-blue-600 text-xs">
                    <RefreshCw size={13} /> Generate
                  </button>
                  <button type="button" onClick={() => setShowPw(!showPw)} className="text-slate-500">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                  <label className="block">Password
                    <input type={showPw ? 'text' : 'password'} className={input} value={form.password}
                           onChange={set('password')} autoComplete="new-password" placeholder="min 8 characters" />
                    <Err k="password" />
                  </label>
                  <label className="block">Confirm password
                    <input type={showPw ? 'text' : 'password'} className={input} value={form.password_confirmation}
                           onChange={set('password_confirmation')} autoComplete="new-password" />
                  </label>
                </div>
              </div>

              <div className="border rounded-xl p-3 space-y-3">
                <div className="font-semibold text-slate-700">User role *</div>
                <select className={input} value={form.role} onChange={set('role')} disabled={isSelf}>
                  <option value="">- select role -</option>
                  {opts.roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                </select>
                <Err k="role" />
                {isSelf && <div className="text-xs text-slate-500">ඔබේම role එක වෙනස් කරන්න බැහැ.</div>}

                {role && (
                  <div className="text-xs text-slate-600">
                    <div className="mb-1">{role.permissions.length} permissions:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {roleModules.map((m) => (
                        <span key={m.label} className="bg-slate-100 rounded-full px-2 py-0.5">
                          {m.label} {m.n}/{m.total}
                        </span>
                      ))}
                      {roleModules.length === 0 && <span>Permissions නැහැ.</span>}
                    </div>
                  </div>
                )}
              </div>

              <div className="border rounded-xl p-3 space-y-3">
                <div className="font-semibold text-slate-700">Locations (branches)</div>
                {isAdminRole ? (
                  <div className="text-slate-500">Admin ට හැම location එකක්ම පෙනෙනවා.</div>
                ) : (
                  <>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {opts.branches.map((b) => (
                        <label key={b.id} className="flex items-center gap-2">
                          <input type="checkbox" checked={form.branch_ids.includes(b.id)} onChange={() => toggleBranch(b.id)} />
                          {b.name} <span className="text-xs text-slate-400">{b.type === 'warehouse' ? 'Warehouse' : 'Branch'}</span>
                        </label>
                      ))}
                    </div>
                    <Err k="branch_ids" />
                    <label className="block">Default location
                      <select className={input} value={form.default_branch_id} onChange={set('default_branch_id')}>
                        <option value="">-</option>
                        {opts.branches.filter((b) => form.branch_ids.includes(b.id)).map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>))}
                      </select>
                      <Err k="default_branch_id" />
                    </label>
                  </>
                )}
              </div>

              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_active} onChange={set('is_active')} disabled={isSelf} /> Active
              </label>
            </div>

            <div className="flex justify-end gap-2 p-4 border-t sticky bottom-0 bg-white">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}