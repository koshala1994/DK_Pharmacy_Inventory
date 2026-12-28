import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, X, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)

const EMPTY = {
  name: '', phone: '', email: '', nic: '', birthday: '', address: '', notes: '',
  credit_allowed: false, credit_limit: '', credit_days: '', is_active: true,
}
const clean = (c) =>
  Object.fromEntries(Object.entries({ ...EMPTY, ...c }).map(([k, v]) => [k, v ?? (typeof EMPTY[k] === 'boolean' ? false : '')]))

export default function Customers() {
  const navigate = useNavigate()
  const can = useAuth((s) => s.can)

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [summary, setSummary] = useState({ count: 0, with_balance: 0, receivable: 0 })
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [loadErr, setLoadErr] = useState('')

  const load = () =>
    api.get('/customers', { params: { search, filter: filter || undefined, page } })
      .then((r) => {
        setRows(r.data.data)
        setMeta({ current_page: r.data.current_page, last_page: r.data.last_page })
        setSummary(r.data.summary)
        setLoadErr('')
      })
      .catch((ex) => setLoadErr(`Load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`))

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [search, filter, page])

  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]
  const Err = ({ k }) => (err(k) ? <span className="text-red-600 text-xs">{err(k)}</span> : null)

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg('')
    try {
      if (form.id) await api.put(`/customers/${form.id}`, form)
      else await api.post('/customers', form)
      setForm(null)
      load()
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    }
  }

  async function remove(c) {
    if (!confirm(`${c.name} delete කරන්නද?`)) return
    try { await api.delete(`/customers/${c.id}`); load() }
    catch (ex) { alert(ex.response?.data?.message || 'Delete කරන්න බැරි වුණා.') }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Customers</h1>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Customers: <b>{summary.count}</b></div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">හිඟ තියෙන: <b>{summary.with_balance}</b></div>
        <div className="bg-blue-700 text-white rounded-xl px-4 py-2 text-sm">Receivable: <b>{money(summary.receivable)}</b></div>
        {can('customers.customer.create') && (
          <button onClick={() => setForm(EMPTY)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Customer
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center text-sm">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={reset(setSearch)} placeholder="Name, phone, code, NIC..." className="w-full outline-none" />
        </div>
        <select value={filter} onChange={reset(setFilter)} className="border rounded-xl px-3 py-2">
          <option value="">All customers</option>
          <option value="due">හිඟ තියෙන</option>
          <option value="credit">Credit customers</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loadErr && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{loadErr}</div>}
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Code', 'Customer', 'Phone', 'Credit', 'Balance', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-slate-400">Customers නැහැ.</td></tr>}
            {rows.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3 font-mono text-xs">{c.code}</td>
                <td className="p-3">
                  <button onClick={() => navigate(`/customers/${c.id}`)} className="font-medium text-blue-700 hover:underline text-left">
                    {c.name}
                  </button>
                </td>
                <td className="p-3">{c.phone || '-'}</td>
                <td className="p-3">
                  {c.credit_allowed
                    ? <span className="text-green-700">Allowed{Number(c.credit_limit) > 0 ? ` · ${money(c.credit_limit)}` : ' · no limit'}</span>
                    : <span className="text-slate-400">-</span>}
                </td>
                <td className={`p-3 font-semibold ${Number(c.balance) > 0 ? 'text-red-600' : Number(c.balance) < 0 ? 'text-green-700' : ''}`}>
                  {Number(c.balance) < 0 ? `${money(-c.balance)} advance` : money(c.balance)}
                </td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    c.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {c.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-3 justify-end">
                    <button onClick={() => navigate(`/customers/${c.id}`)} className="text-blue-600" title="Open"><Eye size={16} /></button>
                    {can('customers.customer.edit') && (
                      <button onClick={() => setForm(clean(c))} className="text-slate-600" title="Edit"><Pencil size={16} /></button>
                    )}
                    {can('customers.customer.delete') && (
                      <button onClick={() => remove(c)} className="text-red-500" title="Delete"><Trash2 size={16} /></button>
                    )}
                  </div>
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
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
              <h3 className="font-bold text-lg">{form.id ? `Edit ${form.code}` : 'New Customer'}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>
            <div className="p-4 grid md:grid-cols-2 gap-3 text-sm">
              <label className="block md:col-span-2">Name *
                <input className={input} value={form.name} onChange={set('name')} autoFocus />
                <Err k="name" />
              </label>
              <label className="block">Phone
                <input className={input} value={form.phone} onChange={set('phone')} />
                <Err k="phone" />
              </label>
              <label className="block">Email
                <input className={input} value={form.email} onChange={set('email')} />
                <Err k="email" />
              </label>
              <label className="block">NIC
                <input className={input} value={form.nic} onChange={set('nic')} />
              </label>
              <label className="block">Birthday
                <input type="date" className={input} value={form.birthday} onChange={set('birthday')} />
                <Err k="birthday" />
              </label>
              <label className="block md:col-span-2">Address
                <input className={input} value={form.address} onChange={set('address')} />
              </label>
              <label className="block md:col-span-2">Notes
                <textarea rows={2} className={input} value={form.notes} onChange={set('notes')} />
              </label>

              <div className="md:col-span-2 border rounded-xl p-3 bg-slate-50 space-y-3">
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={form.credit_allowed} onChange={set('credit_allowed')} /> Credit sales allow කරනවා
                </label>
                {form.credit_allowed && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">Credit limit (Rs.)
                      <input type="number" min="0" className={input} value={form.credit_limit} onChange={set('credit_limit')} placeholder="0 = limit නැහැ" />
                      <Err k="credit_limit" />
                    </label>
                    <label className="block">Credit days
                      <input type="number" min="0" className={input} value={form.credit_days} onChange={set('credit_days')} placeholder="e.g. 30" />
                    </label>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 md:col-span-2">
                <input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Active
              </label>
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