import { useEffect, useState } from 'react'
import { Plus, Pencil, X } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const CFG = {
  routes: {
    label: 'Routes', url: '/distribution/routes', title: 'Route',
    fields: [['name', 'Route name *', true], ['notes', 'Notes']],
    empty: { name: '', notes: '', is_active: true },
    cols: [['name', 'Route'], ['notes', 'Notes']],
  },
  vehicles: {
    label: 'Vehicles', url: '/distribution/vehicles', title: 'Vehicle',
    fields: [['reg_no', 'Registration no *', true], ['driver_name', 'Driver'], ['phone', 'Driver phone']],
    empty: { reg_no: '', driver_name: '', phone: '', is_active: true },
    cols: [['reg_no', 'Vehicle'], ['driver_name', 'Driver'], ['phone', 'Phone']],
  },
}

export default function Masters() {
  const can = useAuth((s) => s.can)
  const canManage = can('distribution.master.manage')

  const [tab, setTab] = useState('routes')
  const [rows, setRows] = useState([])
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')

  const cfg = CFG[tab]
  const load = () => api.get(cfg.url).then((r) => setRows(r.data)).catch((ex) => setMsg(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  useEffect(() => { setRows([]); setMsg(''); load() }, [tab])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg('')
    try {
      if (form.id) await api.put(`${cfg.url}/${form.id}`, form)
      else await api.post(cfg.url, form)
      setForm(null); load()
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Routes & Vehicles</h1>
          <p className="text-sm text-slate-500">Distribution orders වලට තෝරන routes සහ delivery vehicles.</p>
        </div>
        {canManage && (
          <button onClick={() => { setErrors({}); setForm(cfg.empty) }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New {cfg.title}
          </button>
        )}
      </div>

      <div className="flex border-b text-sm">
        {Object.entries(CFG).map(([k, c]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-5 py-2.5 font-medium ${tab === k ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>{c.label}</button>
        ))}
      </div>
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{[...cfg.cols.map(([, l]) => l), 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={cfg.cols.length + 2} className="p-10 text-center text-slate-400">කිසිවක් නැහැ.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                {cfg.cols.map(([k]) => <td key={k} className="p-3">{r[k] || '-'}</td>)}
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {r.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  {canManage && <button onClick={() => { setErrors({}); setForm({ ...cfg.empty, ...r }) }} className="text-blue-600"><Pencil size={16} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">{form.id ? `Edit ${cfg.title}` : `New ${cfg.title}`}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>
            <div className="p-4 space-y-3 text-sm">
              {cfg.fields.map(([k, label, focus]) => (
                <label key={k} className="block">{label}
                  <input className={input} value={form[k] ?? ''} onChange={set(k)} autoFocus={!!focus} />
                  {err(k) && <span className="text-red-600 text-xs">{err(k)}</span>}
                </label>
              ))}
              {form.id && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={!!form.is_active} onChange={set('is_active')} /> Active
                </label>
              )}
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