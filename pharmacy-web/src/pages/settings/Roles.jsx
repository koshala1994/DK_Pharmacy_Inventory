import { useEffect, useState } from 'react'
import api from '../../api/client'
import PermissionTree from '../../components/PermissionTree'
import { useAuth } from '../../store/auth'

const errText = (ex) => {
  const d = ex.response?.data
  if (d?.errors) return Object.values(d.errors).flat().join(' ')
  const where = d?.file ? `${d.file.split(/[\\/]/).slice(-3).join('/')}:${d.line}` : ''
  return [d?.message || ex.message, where].filter(Boolean).join('  @  ')
}
export default function Roles() {
  const can = useAuth((s) => s.can)
  const manage = can('settings.roles.manage')

  const [roles, setRoles] = useState([])
  const [tree, setTree] = useState([])
  const [treeLoaded, setTreeLoaded] = useState(false)
  const [loadErr, setLoadErr] = useState('')
  const [current, setCurrent] = useState(null) // {id?, name, permissions[]}
  const [msg, setMsg] = useState('')

  async function loadRoles() {
  try { setRoles((await api.get('/roles')).data) }
  catch (ex) {
    setLoadErr((p) => (p ? p + '\n' : '') + `Roles load වුණේ නැහැ (${ex.response?.status || 'network'}): ${errText(ex)}`)
  }
}
async function loadTree() {
  try { setTree((await api.get('/permissions/tree')).data); setTreeLoaded(true) }
  catch (ex) {
    setLoadErr((p) => (p ? p + '\n' : '') + `Permission tree load වුණේ නැහැ (${ex.response?.status || 'network'}): ${errText(ex)}`)
  }
}
  useEffect(() => { loadRoles(); loadTree() }, [])

  async function save() {
    setMsg('')
    if (!current.name.trim()) return setMsg('Role name එක දාන්න.')
    try {
      const payload = { name: current.name, permissions: current.permissions }
      if (current.id) await api.put(`/roles/${current.id}`, payload)
      else await api.post('/roles', payload)
      setMsg('Saved'); setCurrent(null); loadRoles()
    } catch (ex) {
      setMsg(errText(ex))
    }
  }

  async function remove(role) {
    if (!confirm(`Delete role "${role.name}"?`)) return
    try { await api.delete(`/roles/${role.id}`); setMsg(''); loadRoles() }
    catch (ex) { setMsg(errText(ex)) }
  }

  const copyFrom = (id) => {
    const r = roles.find((x) => String(x.id) === String(id))
    if (r) setCurrent({ ...current, permissions: [...r.permissions] })
  }

  const locked = !manage || current?.name === 'Admin'

  return (
    <div className="p-6 grid lg:grid-cols-3 gap-6">
      {/* Roles list */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">Roles</h2>
          {manage && (
            <button className="bg-blue-600 text-white px-3 py-1 rounded-lg"
                    onClick={() => { setMsg(''); setCurrent({ name: '', permissions: [] }) }}>
              + New role
            </button>
          )}
        </div>
        {msg && <div className="text-sm text-slate-600">{msg}</div>}
        {roles.map((r) => (
          <div key={r.id} className="border rounded-lg p-3 bg-white flex justify-between items-center">
            <div>
              <div className="font-medium">{r.name}</div>
              <div className="text-xs text-slate-500">{r.users_count} users · {r.permissions.length} permissions</div>
            </div>
            <div className="space-x-2 text-sm">
              <button className="text-blue-600" onClick={() => { setMsg(''); setCurrent({ ...r, permissions: [...r.permissions] }) }}>
                {manage ? 'Edit' : 'View'}
              </button>
              {manage && r.name !== 'Admin' && (
                <button className="text-red-600" onClick={() => remove(r)}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Editor */}
      <div className="lg:col-span-2">
        {loadErr && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 mb-3 whitespace-pre-wrap">{loadErr}</div>}

        {current ? (
          <div className="space-y-4">
            <div className="flex gap-3 flex-wrap items-end">
              <label className="text-sm">Role name
                <input className="block border rounded-lg p-2 w-72 mt-1" placeholder="e.g. Cashier"
                       disabled={locked} value={current.name}
                       onChange={(e) => setCurrent({ ...current, name: e.target.value })} />
              </label>

              {manage && !current.id && (
                <label className="text-sm">Copy permissions from
                  <select className="block border rounded-lg p-2 mt-1" defaultValue="" onChange={(e) => copyFrom(e.target.value)}>
                    <option value="">- none -</option>
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </label>
              )}
            </div>

            {current.name === 'Admin' && (
              <div className="text-sm text-amber-700 bg-amber-50 p-2 rounded">
                Admin role always has full access and cannot be edited.
              </div>
            )}

            {!treeLoaded && !loadErr && <div className="text-slate-500">Loading permission tree...</div>}

            {treeLoaded && (
              <PermissionTree
                key={current.id ?? 'new'}
                tree={tree}
                value={current.permissions}
                disabled={locked}
                defaultOpen={!current.id}
                onChange={(p) => setCurrent({ ...current, permissions: p })}
              />
            )}

            {!locked && (
              <div className="space-x-2">
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg" onClick={save}>Save</button>
                <button className="px-4 py-2" onClick={() => setCurrent(null)}>Cancel</button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-slate-500">Select a role to view or edit its permissions, or click "+ New role".</div>
        )}
      </div>
    </div>
  )
}