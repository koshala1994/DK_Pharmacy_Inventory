import { useEffect, useState } from 'react'
import { Plus, Pencil, X, Warehouse, Store, RefreshCw } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

const EMPTY = { type: 'branch', name: '', code: '', warehouse_id: '', phone: '', address: '', is_active: true }
const clean = (l) => Object.fromEntries(Object.entries({ ...EMPTY, ...l }).map(([k, v]) => [k, v ?? '']))

export default function Locations() {
  const can = useAuth((s) => s.can)
  const branchId = useBranch((s) => s.branchId)

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')

  async function load() {
    setLoading(true); setLoadErr('')
    try {
      const { data } = await api.get('/locations')
      setRows(Array.isArray(data) ? data : Object.values(data || {}))
    } catch (ex) {
      setLoadErr(`Locations load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [branchId])

  const warehouses = rows.filter((r) => r.type === 'warehouse' && r.is_active)
  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]
  const Err = ({ k }) => (err(k) ? <span className="text-red-600 text-xs">{err(k)}</span> : null)

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg('')
    const payload = { ...form, warehouse_id: form.type === 'branch' ? form.warehouse_id || null : null }
    try {
      if (form.id) await api.put(`/locations/${form.id}`, payload)
      else await api.post('/locations', payload)
      setForm(null)
      await load()
      useAuth.getState().fetchMe() // top bar branch selector refresh
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Warehouses & Locations</h1>
          <p className="text-sm text-slate-500">
            Warehouse එකෙන් TGN එකෙන් Showrooms වලට stock යනවා. Showrooms අතර Item Transfers.
          </p>
        </div>
        <button onClick={load} title="Reload" className="border rounded-xl p-2 text-slate-600 hover:bg-slate-50">
          <RefreshCw size={18} />
        </button>
        {can('inventory.location.create') && (
          <button onClick={() => setForm(EMPTY)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Location
          </button>
        )}
      </div>

      {loadErr && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 flex items-center gap-3">
          <span>{loadErr}</span>
          <button onClick={load} className="ml-auto underline">Retry</button>
        </div>
      )}
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Location', 'Type', 'Stock from', 'Stock qty', 'Pending TGN', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-slate-400">Loading...</td></tr>
            )}
            {!loading && !loadErr && rows.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-slate-400">Locations නැහැ.</td></tr>
            )}
            {rows.map((l) => (
              <tr key={l.id} className="border-t">
                <td className="p-3">
                  <div className="font-medium">{l.name}</div>
                  <div className="text-xs text-slate-500">{l.code}{l.phone ? ` · ${l.phone}` : ''}</div>
                </td>
                <td className="p-3">
                  {l.type === 'warehouse'
                    ? <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 rounded-full px-2 py-0.5 text-xs font-medium"><Warehouse size={12} /> Warehouse</span>
                    : <span className="inline-flex items-center gap-1 bg-violet-100 text-violet-700 rounded-full px-2 py-0.5 text-xs font-medium"><Store size={12} /> Branch</span>}
                </td>
                <td className="p-3">{l.type === 'branch' ? l.warehouse_name || '-' : 'GRN (Purchases)'}</td>
                <td className="p-3 font-semibold">{l.stock_qty}</td>
                <td className="p-3">
                  {l.pending_incoming > 0
                    ? <span className="bg-amber-100 text-amber-800 rounded-full px-2 py-0.5 text-xs font-medium">{l.pending_incoming} to accept</span>
                    : '-'}
                </td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    l.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {l.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  {can('inventory.location.edit') && (
                    <button onClick={() => setForm(clean(l))} className="text-blue-600"><Pencil size={16} /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">{form.id ? 'Edit Location' : 'New Location'}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>
            <div className="p-4 space-y-3 text-sm">
              <div className="flex gap-4">
                {[['branch', 'Branch'], ['warehouse', 'Warehouse']].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2">
                    <input type="radio" name="ltype" checked={form.type === v}
                           onChange={() => setForm({ ...form, type: v })} /> {l}
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block col-span-2">Name *
                  <input className={input} value={form.name} onChange={set('name')} autoFocus />
                  <Err k="name" />
                </label>
                <label className="block">Code *
                  <input className={input} value={form.code} onChange={set('code')} placeholder="MHG" />
                  <Err k="code" />
                </label>
              </div>

              {form.type === 'branch' && (
                <label className="block">Stock ලබාගන්නේ (Warehouse) *
                  <select className={input} value={form.warehouse_id} onChange={set('warehouse_id')}>
                    <option value="">-</option>
                    {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                  <Err k="warehouse_id" />
                </label>
              )}

              <label className="block">Phone
                <input className={input} value={form.phone} onChange={set('phone')} />
              </label>
              <label className="block">Address
                <textarea rows={2} className={input} value={form.address} onChange={set('address')} />
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Active
              </label>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2">Cancel</button>
              <button className="bg-blue-600 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}