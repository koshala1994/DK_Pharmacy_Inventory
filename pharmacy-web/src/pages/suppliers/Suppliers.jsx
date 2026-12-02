import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const EMPTY = {
  name: '', phone: '', email: '', address: '',
  bank_name: '', bank_branch: '', account_name: '', account_no: '',
  payment_type: 'cash', credit_period_days: '', is_active: true,
}
const clean = (s) => Object.fromEntries(Object.entries({ ...EMPTY, ...s }).map(([k, v]) => [k, v ?? '']))

export default function Suppliers() {
  const can = useAuth((s) => s.can)
  const [rows, setRows] = useState([])
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')

  const load = () => api.get('/suppliers').then((r) => setRows(r.data))
  useEffect(() => { load() }, [])

  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg('')
    const payload = {
      ...form,
      credit_period_days: form.payment_type === 'credit' ? Number(form.credit_period_days) || null : null,
    }
    try {
      if (form.id) await api.put(`/suppliers/${form.id}`, payload)
      else await api.post('/suppliers', payload)
      setForm(null); load()
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Error')
    }
  }

  async function remove(s) {
    if (!confirm(`Delete "${s.name}"?`)) return
    try { await api.delete(`/suppliers/${s.id}`); setMsg(''); load() }
    catch (ex) { setMsg(ex.response?.data?.message || 'Error') }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'
  const Err = ({ k }) => (err(k) ? <span className="text-red-600 text-xs">{err(k)}</span> : null)

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Suppliers</h1>
        {can('suppliers.supplier.create') && (
          <button onClick={() => setForm(EMPTY)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Supplier
          </button>
        )}
      </div>
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Name', 'Phone', 'Terms', 'Bank details', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-slate-400">No suppliers.</td></tr>}
            {rows.map((s) => (
              <tr key={s.id} className="border-t align-top">
                <td className="p-3">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.email || ''}</div>
                </td>
                <td className="p-3">{s.phone || '-'}</td>
                <td className="p-3">
                  {s.payment_type === 'credit'
                    ? <span className="bg-amber-100 text-amber-800 rounded-full px-2 py-0.5 text-xs font-medium">Credit · {s.credit_period_days} days</span>
                    : <span className="bg-slate-100 text-slate-700 rounded-full px-2 py-0.5 text-xs font-medium">Cash</span>}
                </td>
                <td className="p-3 text-xs">
                  {s.account_no ? (
                    <>
                      <div className="font-medium">{s.bank_name} {s.bank_branch && `· ${s.bank_branch}`}</div>
                      <div>{s.account_name}</div>
                      <div className="text-slate-500">{s.account_no}</div>
                    </>
                  ) : '-'}
                </td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    s.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {s.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-3 justify-end">
                    {can('suppliers.supplier.edit') && (
                      <button onClick={() => setForm(clean(s))} className="text-blue-600"><Pencil size={16} /></button>)}
                    {can('suppliers.supplier.delete') && (
                      <button onClick={() => remove(s)} className="text-red-500"><Trash2 size={16} /></button>)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
              <h3 className="font-bold text-lg">{form.id ? 'Edit Supplier' : 'New Supplier'}</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button>
            </div>

            <div className="p-4 space-y-4 text-sm">
              <label className="block">Name *
                <input className={input} value={form.name} onChange={set('name')} autoFocus />
                <Err k="name" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">Phone
                  <input className={input} value={form.phone} onChange={set('phone')} />
                </label>
                <label className="block">Email
                  <input className={input} value={form.email} onChange={set('email')} />
                  <Err k="email" />
                </label>
              </div>
              <label className="block">Address
                <textarea rows={2} className={input} value={form.address} onChange={set('address')} />
              </label>

              <div className="border rounded-xl p-3 space-y-3">
                <div className="font-semibold text-slate-700">Payment terms</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">Type *
                    <select className={input} value={form.payment_type} onChange={set('payment_type')}>
                      <option value="cash">Cash</option>
                      <option value="credit">Credit</option>
                    </select>
                  </label>
                  {form.payment_type === 'credit' && (
                    <label className="block">Credit period (days) *
                      <input type="number" min="1" max="365" className={input}
                             value={form.credit_period_days} onChange={set('credit_period_days')} placeholder="30" />
                      <Err k="credit_period_days" />
                    </label>
                  )}
                </div>
              </div>

              <div className="border rounded-xl p-3 space-y-3">
                <div className="font-semibold text-slate-700">Bank details</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">Bank
                    <input className={input} value={form.bank_name} onChange={set('bank_name')} placeholder="HNB" />
                  </label>
                  <label className="block">Branch
                    <input className={input} value={form.bank_branch} onChange={set('bank_branch')} placeholder="Maharagama" />
                  </label>
                  <label className="block">Account name
                    <input className={input} value={form.account_name} onChange={set('account_name')} />
                  </label>
                  <label className="block">Account no
                    <input className={input} value={form.account_no} onChange={set('account_no')} />
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2">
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