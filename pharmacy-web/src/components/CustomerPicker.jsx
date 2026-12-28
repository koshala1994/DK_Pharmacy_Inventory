import { useEffect, useState } from 'react'
import { Search, UserPlus, X, User } from 'lucide-react'
import api from '../api/client'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)

export function creditInfo(c) {
  if (!c.credit_allowed) return 'Credit නැහැ'
  const limit = Number(c.credit_limit)
  if (limit <= 0) return 'Credit: no limit'
  return `Credit available ${money(Math.max(0, limit - Number(c.balance)))}`
}

export default function CustomerPicker({ customer, onChange, canCreate }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      api.get('/pos/customers', { params: { q } }).then((r) => setRes(r.data)).catch(() => setRes([]))
    }, 150)
    return () => clearTimeout(t)
  }, [q, open])

  const pick = (c) => { onChange(c); setQ(''); setOpen(false) }

  async function quickAdd(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const { data } = await api.post('/pos/customers', form)
      setAdding(false); setForm({ name: '', phone: '' })
      pick(data)
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Customer save වුණේ නැහැ.')
    } finally {
      setBusy(false)
    }
  }

  if (customer) {
    const bal = Number(customer.balance)
    return (
      <div className="flex items-center gap-3 rounded-xl border bg-blue-50/60 px-3 py-2 text-sm">
        <User size={18} className="text-blue-600" />
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate">{customer.name} <span className="text-xs font-normal text-slate-500">{customer.phone}</span></div>
          <div className="text-xs text-slate-600">
            {bal > 0 && <span className="text-red-600 font-medium">Due {money(bal)} · </span>}
            {bal < 0 && <span className="text-green-700 font-medium">Advance {money(-bal)} · </span>}
            {creditInfo(customer)}
          </div>
        </div>
        <button type="button" onClick={() => onChange(null)} className="text-slate-400 hover:text-red-500" title="Walk-in customer"><X size={16} /></button>
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="flex-1 flex items-center gap-2 border rounded-xl px-3 py-2 text-sm">
          <User size={16} className="text-slate-400" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
            placeholder="Walk-in customer (Customer කෙනෙක් නම් name / phone search කරන්න)"
            className="w-full outline-none" />
          <Search size={14} className="text-slate-300" />
        </div>
        {canCreate && (
          <button type="button" onClick={() => { setErr(''); setAdding(true) }}
            className="flex items-center gap-1.5 border rounded-xl px-3 text-sm text-blue-600 hover:bg-blue-50">
            <UserPlus size={16} /> New
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-64 overflow-y-auto">
          {res.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">Customers නැහැ.</div>}
          {res.map((c) => (
            <button type="button" key={c.id} onMouseDown={(e) => { e.preventDefault(); pick(c) }}
              className="w-full text-left px-4 py-2 border-b last:border-b-0 hover:bg-blue-50 text-sm">
              <div className="font-medium">{c.name} <span className="text-xs text-slate-500">{c.phone} · {c.code}</span></div>
              <div className="text-xs text-slate-500">
                {Number(c.balance) > 0 && <span className="text-red-600">Due {money(c.balance)} · </span>}
                {creditInfo(c)}
              </div>
            </button>
          ))}
        </div>
      )}

      {adding && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={quickAdd} className="bg-white rounded-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold">New customer</h3>
              <button type="button" onClick={() => setAdding(false)}><X /></button>
            </div>
            <div className="p-4 space-y-3 text-sm">
              <label className="block">Name *
                <input className="w-full border rounded-lg p-2 mt-1" value={form.name} autoFocus
                       onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="block">Phone
                <input className="w-full border rounded-lg p-2 mt-1" value={form.phone}
                       onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </label>
              <div className="text-xs text-slate-500">Credit දෙන්න ඕන නම් පස්සේ Customers page එකෙන් "Credit allowed" කරන්න.</div>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setAdding(false)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}