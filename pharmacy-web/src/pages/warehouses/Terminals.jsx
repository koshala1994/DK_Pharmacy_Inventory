import { useEffect, useState } from 'react'
import { Plus, Pencil, X, Monitor } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const EMPTY = { branch_id: '', code: '', name: '', is_active: true }

export default function Terminals() {
  const can = useAuth((s) => s.can)
  const [rows, setRows] = useState([])
  const [locations, setLocations] = useState([])
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')

  const load = () => api.get('/terminals').then((r) => setRows(r.data))
  useEffect(() => {
    load()
    api.get('/locations').then((r) => setLocations(r.data.filter((l) => l.is_active))).catch(() => {})
  }, [])

  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]
  const Err = ({ k }) => (err(k) ? <span className="text-red-600 text-xs">{err(k)}</span> : null)

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg('')
    try {
      if (form.id) await api.put(`/terminals/${form.id}`, form)
      else await api.post('/terminals', form)
      setForm(null); load()
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    }
  }

  const input = 'w-full border rounded-lg p-2 mt-1 disabled:bg-slate-100'

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">POS Terminals</h1>
          <p className="text-sm text-slate-500">
            එක location එකක POS computers කිහිපයක් තියෙනවා නම් හැම එකකටම terminal එකක් හදන්න. හැම terminal එකකටම වෙනම bill number series එකක් තියෙනවා.
          </p>
        </div>
        {can('inventory.location.create') && (
          <button onClick={() => setForm(EMPTY)}
            className="flex items-center gap-2 bg-[#0DBF70] hover:bg-[#08A65A] text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Terminal
          </button>
        )}
      </div>
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Terminal', 'Location', 'Next bill no', 'Today', 'Last sale', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-slate-400">
                Terminals නැහැ. POS page එක පළවෙනි වතාවට open කරද්දී P1 ඉබේම හැදෙනවා.
              </td></tr>
            )}
            {rows.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="p-3">
                  <div className="flex items-center gap-2 font-medium"><Monitor size={16} className="text-blue-600" /> {t.name}</div>
                  <div className="text-xs text-slate-500">{t.code}</div>
                </td>
                <td className="p-3">{t.branch_name}</td>
                <td className="p-3 font-mono text-xs">{t.next_invoice}</td>
                <td className="p-3">{t.today_count} bills · {money(t.today_total)}</td>
                <td className="p-3">{t.last_sale_at ? new Date(t.last_sale_at).toLocaleString() : '-'}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    t.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {t.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  {can('inventory.location.edit') && (
                    <button onClick={() => setForm({ ...t })} className="text-blue-600"><Pencil size={16} /></button>
                  )}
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
              <h3 className="font-bold text-lg">{form.id ? 'Edit Terminal' : 'New Terminal'}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>
            <div className="p-4 space-y-3 text-sm">
              {!form.id && (
                <label className="block">Location *
                  <select className={input} value={form.branch_id} onChange={set('branch_id')}>
                    <option value="">-</option>
                    {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <Err k="branch_id" />
                </label>
              )}
              <div className="grid grid-cols-3 gap-3">
                <label className="block col-span-2">Name *
                  <input className={input} value={form.name} onChange={set('name')} placeholder="POS 2" autoFocus />
                  <Err k="name" />
                </label>
                <label className="block">Code *
                  <input className={input} value={form.code} onChange={set('code')} placeholder="P2" />
                  <Err k="code" />
                </label>
              </div>
              <div className="text-xs text-slate-500">
                Bill number: <b>{'<location code>'}-{form.code || 'P2'}-000001</b>. Code එක වෙනස් කළොත් බලපාන්නේ අලුත් bills වලට විතරයි.
              </div>
              {form.id && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Active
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