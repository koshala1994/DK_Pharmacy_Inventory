import { useEffect, useState } from 'react'
import { Plus, Pencil, Search, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const EMPTY = {
  name: '', designation: '', nic: '', phone: '', address: '', joined_on: '', resigned_on: '',
  basic_salary: '', fixed_allowance: '', ot_rate: '', epf_applicable: true, epf_no: '',
  bank_name: '', bank_branch: '', account_no: '', emergency_name: '', emergency_phone: '', notes: '', is_active: true,
}
const clean = (e) => Object.fromEntries(Object.entries({ ...EMPTY, ...e }).map(([k, v]) => [k, v ?? (typeof EMPTY[k] === 'boolean' ? false : '')]))

export default function Staff() {
  const can = useAuth((s) => s.can)
  const manage = can('hr.staff.manage')

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [summary, setSummary] = useState({ active: 0, basic_total: 0 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('active')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [loadErr, setLoadErr] = useState('')

  const load = () => api.get('/hr/staff', { params: { search, status: status || undefined, page } })
    .then((r) => {
      setRows(r.data.data); setSummary(r.data.summary)
      setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }); setLoadErr('')
    }).catch((ex) => setLoadErr(`Load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`))

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [search, status, page])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]
  const Err = ({ k }) => (err(k) ? <span className="text-red-600 text-xs">{err(k)}</span> : null)
  const input = 'w-full border rounded-lg p-2 mt-1'
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg('')
    try {
      if (form.id) await api.put(`/hr/staff/${form.id}`, form)
      else await api.post('/hr/staff', form)
      setForm(null); load()
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Staff</h1>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Active: <b>{summary.active}</b></div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Monthly basic: <b>{money(summary.basic_total)}</b></div>
        {manage && (
          <button onClick={() => { setErrors({}); setMsg(''); setForm(EMPTY) }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold"><Plus size={18} /> New Employee</button>
        )}
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center text-sm">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={reset(setSearch)} placeholder="Name, code, NIC, phone..." className="w-full outline-none" />
        </div>
        <select value={status} onChange={reset(setStatus)} className="border rounded-xl px-3 py-2">
          <option value="active">Active</option><option value="inactive">Inactive / resigned</option><option value="">All</option>
        </select>
      </div>
      {loadErr && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{loadErr}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Code', 'Name', 'Phone', 'Joined', 'Basic', 'Allowance', 'EPF', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-slate-400">Staff නැහැ.</td></tr>}
            {rows.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="p-3 font-mono text-xs">{e.code}</td>
                <td className="p-3"><div className="font-medium">{e.name}</div><div className="text-xs text-slate-500">{e.designation}</div></td>
                <td className="p-3">{e.phone || '-'}</td>
                <td className="p-3">{e.joined_on || '-'}</td>
                <td className="p-3 font-medium">{money(e.basic_salary)}</td>
                <td className="p-3">{money(e.fixed_allowance)}</td>
                <td className="p-3">{e.epf_applicable ? (e.epf_no || 'Yes') : '-'}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${e.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {e.is_active ? 'Active' : e.resigned_on ? `Resigned ${e.resigned_on}` : 'Inactive'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  {manage && <button onClick={() => { setErrors({}); setMsg(''); setForm(clean(e)) }} className="text-blue-600"><Pencil size={16} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-3 text-sm">
        <span className="text-slate-500">Page {meta.current_page} of {meta.last_page}</span>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronLeft size={16} /></button>
        <button disabled={page >= meta.last_page} onClick={() => setPage(page + 1)} className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronRight size={16} /></button>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-3xl max-h-[94vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
              <h3 className="font-bold text-lg">{form.id ? `Edit ${form.code}` : 'New Employee'}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>
            <div className="p-4 grid md:grid-cols-3 gap-3 text-sm">
              <label className="block md:col-span-2">Name *<input className={input} value={form.name} onChange={set('name')} autoFocus /><Err k="name" /></label>
              <label className="block">Designation<input className={input} value={form.designation} onChange={set('designation')} placeholder="Pharmacist, Cashier..." /></label>
              <label className="block">NIC<input className={input} value={form.nic} onChange={set('nic')} /></label>
              <label className="block">Phone<input className={input} value={form.phone} onChange={set('phone')} /></label>
              <label className="block">Joined on<input type="date" className={input} value={form.joined_on} onChange={set('joined_on')} /></label>
              <label className="block md:col-span-3">Address<input className={input} value={form.address} onChange={set('address')} /></label>

              <div className="md:col-span-3 border rounded-xl p-3 bg-slate-50 grid md:grid-cols-3 gap-3">
                <div className="md:col-span-3 font-semibold">Salary</div>
                <label className="block">Basic salary (Rs./month) *<input type="number" step="0.01" min="0" className={input} value={form.basic_salary} onChange={set('basic_salary')} /><Err k="basic_salary" /></label>
                <label className="block">Fixed allowance<input type="number" step="0.01" min="0" className={input} value={form.fixed_allowance} onChange={set('fixed_allowance')} /></label>
                <label className="block">OT rate (Rs./hour)<input type="number" step="0.01" min="0" className={input} value={form.ot_rate} onChange={set('ot_rate')} placeholder="හිස්: basic/240 × 1.5" /></label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.epf_applicable} onChange={set('epf_applicable')} /> EPF / ETF applicable</label>
                <label className="block md:col-span-2">EPF no<input className={input} value={form.epf_no} onChange={set('epf_no')} disabled={!form.epf_applicable} /></label>
              </div>

              <label className="block">Bank<input className={input} value={form.bank_name} onChange={set('bank_name')} /></label>
              <label className="block">Branch<input className={input} value={form.bank_branch} onChange={set('bank_branch')} /></label>
              <label className="block">Account no<input className={input} value={form.account_no} onChange={set('account_no')} /></label>
              <label className="block">Emergency contact<input className={input} value={form.emergency_name} onChange={set('emergency_name')} /></label>
              <label className="block">Emergency phone<input className={input} value={form.emergency_phone} onChange={set('emergency_phone')} /></label>
              <label className="block">Resigned on<input type="date" className={input} value={form.resigned_on} onChange={set('resigned_on')} /></label>
              <label className="block md:col-span-3">Notes<input className={input} value={form.notes} onChange={set('notes')} /></label>
              {form.id && <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Active</label>}
              {msg && <div className="md:col-span-3 bg-red-50 text-red-700 rounded-lg p-2">{msg}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t sticky bottom-0 bg-white">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2">Cancel</button>
              <button className="bg-blue-600 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}