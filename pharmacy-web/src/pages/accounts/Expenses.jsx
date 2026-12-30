import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2, X, Search, Settings2, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('en-CA') }

export default function Expenses() {
  const can = useAuth((s) => s.can)

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [total, setTotal] = useState(0)
  const [cats, setCats] = useState([])
  const [accounts, setAccounts] = useState([])
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(today())
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null)
  const [catModal, setCatModal] = useState(false)
  const [newCat, setNewCat] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const loadCats = () => api.get('/accounts/expense-categories').then((r) => setCats(r.data)).catch(() => {})
  const load = useCallback(() =>
    api.get('/accounts/expenses', { params: { from: from || undefined, to: to || undefined, category_id: category || undefined, search: search || undefined, page } })
      .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }); setTotal(r.data.summary.total) })
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [from, to, category, search, page])

  useEffect(() => { loadCats(); api.get('/accounts').then((r) => setAccounts(r.data.accounts.filter((a) => a.is_active))).catch(() => {}) }, [])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  async function save(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await api.post('/accounts/expenses', { ...form, amount: Number(form.amount) })
      setForm(null); load()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Error')
    } finally { setBusy(false) }
  }

  async function remove(x) {
    if (!confirm(`${x.exp_no} (${money(x.amount)}) delete කරන්නද? Account එකට ආපහු එකතු වෙනවා.`)) return
    try { await api.delete(`/accounts/expenses/${x.id}`); load() }
    catch (ex) { alert(ex.response?.data?.message || 'Delete කරන්න බැරි වුණා.') }
  }

  async function addCat(e) {
    e.preventDefault()
    if (!newCat.trim()) return
    try { await api.post('/accounts/expense-categories', { name: newCat.trim() }); setNewCat(''); loadCats() }
    catch (ex) { alert(Object.values(ex.response?.data?.errors || {}).flat().join(' ') || 'Error') }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Expenses</h1>
        <div className="bg-blue-700 text-white rounded-xl px-4 py-2 text-sm">Total: <b>{money(total)}</b></div>
        {can('accounts.expense.create') && (
          <>
            <button onClick={() => setCatModal(true)} className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700"><Settings2 size={16} /> Categories</button>
            <button onClick={() => { setErr(''); setForm({ category_id: '', expense_date: today(), amount: '', account_id: '', payee: '', reference: '', notes: '' }) }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold"><Plus size={18} /> New Expense</button>
          </>
        )}
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center text-sm">
        <label className="flex items-center gap-2">From <input type="date" value={from} onChange={reset(setFrom)} className="border rounded-lg p-2" /></label>
        <label className="flex items-center gap-2">To <input type="date" value={to} onChange={reset(setTo)} className="border rounded-lg p-2" /></label>
        <select value={category} onChange={reset(setCategory)} className="border rounded-xl px-3 py-2">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex-1 min-w-[180px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={reset(setSearch)} placeholder="Payee, reference, notes..." className="w-full outline-none" />
        </div>
      </div>
      {err && !form && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['No', 'Date', 'Category', 'Payee / Notes', 'Paid from', 'By', 'Amount', ''].map((h) => <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">Expenses නැහැ.</td></tr>}
            {rows.map((x) => (
              <tr key={x.id} className="border-t">
                <td className="p-3 font-mono text-xs">{x.exp_no}</td>
                <td className="p-3 whitespace-nowrap">{x.expense_date}</td>
                <td className="p-3">{x.category?.name}</td>
                <td className="p-3">{x.payee || '-'}<div className="text-xs text-slate-500">{x.reference} {x.notes}</div></td>
                <td className="p-3">{x.account?.name}</td>
                <td className="p-3">{x.user?.name || '-'}</td>
                <td className="p-3 font-semibold whitespace-nowrap">{money(x.amount)}</td>
                <td className="p-3 text-right">
                  {can('accounts.expense.delete') && <button onClick={() => remove(x)} className="text-red-500"><Trash2 size={16} /></button>}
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
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-lg">
            <div className="flex items-center justify-between p-4 border-b"><h3 className="font-bold text-lg">New Expense</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button></div>
            <div className="p-4 grid grid-cols-2 gap-3 text-sm">
              <label className="block">Category *
                <select className={input} value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">-</option>{cats.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></label>
              <label className="block">Date *
                <input type="date" max={today()} className={input} value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} /></label>
              <label className="block">Amount (Rs.) *
                <input type="number" step="0.01" min="0.01" className={input} value={form.amount} autoFocus
                       onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
              <label className="block">Paid from *
                <select className={input} value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                  <option value="">-</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>)}
                </select></label>
              <label className="block col-span-2">Payee
                <input className={input} value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} placeholder="e.g. CEB, landlord" /></label>
              <label className="block">Reference
                <input className={input} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="bill / receipt no" /></label>
              <label className="block">Notes
                <input className={input} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
              {err && <div className="col-span-2 bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {catModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-4 border-b"><h3 className="font-bold text-lg">Expense categories</h3>
              <button onClick={() => setCatModal(false)}><X /></button></div>
            <div className="p-4 space-y-3 text-sm">
              <form onSubmit={addCat} className="flex gap-2">
                <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category..." className="flex-1 border rounded-lg p-2" />
                <button className="bg-blue-600 text-white rounded-lg px-4 font-semibold">Add</button>
              </form>
              <div className="max-h-72 overflow-y-auto divide-y border rounded-xl">
                {cats.map((c) => (
                  <div key={c.id} className="flex items-center justify-between px-3 py-2">
                    <span className={c.is_active ? '' : 'text-slate-400 line-through'}>{c.name}</span>
                    <button onClick={async () => { await api.put(`/accounts/expense-categories/${c.id}`, { name: c.name, is_active: !c.is_active }); loadCats() }}
                      className="text-xs text-blue-600">{c.is_active ? 'Disable' : 'Enable'}</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}