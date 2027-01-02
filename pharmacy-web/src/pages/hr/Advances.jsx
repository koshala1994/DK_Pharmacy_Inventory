import { useEffect, useState } from 'react'
import { Plus, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')
const TONE = { active: 'bg-amber-100 text-amber-800', cleared: 'bg-green-100 text-green-700', cancelled: 'bg-slate-200 text-slate-600' }

export default function Advances() {
  const can = useAuth((s) => s.can)
  const manage = can('hr.advance.manage')

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [staff, setStaff] = useState([])
  const [accounts, setAccounts] = useState([])
  const [form, setForm] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api.get('/hr/advances', { params: { status: status || undefined, page } })
    .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }) })
    .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  useEffect(() => { load() }, [status, page])

  function openForm() {
    setErr('')
    api.get('/hr/staff', { params: { status: 'active', per_page: 200 } }).then((r) => setStaff(r.data.data)).catch(() => {})
    api.get('/accounts').then((r) => setAccounts(r.data.accounts.filter((a) => a.is_active))).catch(() => {})
    setForm({ employee_id: '', amount: '', installment: '', account_id: '', issued_on: today(), notes: '' })
  }

  async function save(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await api.post('/hr/advances', { ...form, amount: Number(form.amount), installment: Number(form.installment) })
      setForm(null); load()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Error')
    } finally { setBusy(false) }
  }

  async function cancel(a) {
    if (!confirm(`${a.adv_no} cancel කරන්නද? ගාණ account එකට ආපහු එකතු වෙනවා.`)) return
    try { await api.post(`/hr/advances/${a.id}/cancel`); load() }
    catch (ex) { alert(ex.response?.data?.message || 'Cancel කරන්න බැරි වුණා.') }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Salary Advances</h1>
          <p className="text-sm text-slate-500">Advance එකක් දුන්නාම Payroll එකේ මාසික installment එක ඉබේම කපනවා.</p>
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="border rounded-xl px-3 py-2 text-sm">
          <option value="">All</option><option value="active">Active</option><option value="cleared">Cleared</option><option value="cancelled">Cancelled</option>
        </select>
        {manage && <button onClick={openForm} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold"><Plus size={18} /> Issue Advance</button>}
      </div>
      {err && !form && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Advance', 'Employee', 'Issued', 'Amount', 'Installment', 'Balance', 'Status', ''].map((h) => <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">Advances නැහැ.</td></tr>}
            {rows.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="p-3 font-mono text-xs">{a.adv_no}</td>
                <td className="p-3"><div className="font-medium">{a.employee?.name}</div><div className="text-xs text-slate-500">{a.employee?.code}</div></td>
                <td className="p-3">{a.issued_on}</td>
                <td className="p-3">{money(a.amount)}</td>
                <td className="p-3">{money(a.installment)}</td>
                <td className="p-3 font-semibold">{money(a.balance)}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${TONE[a.status]}`}>{a.status}</span></td>
                <td className="p-3 text-right">
                  {manage && a.status === 'active' && Number(a.balance) === Number(a.amount) && (
                    <button onClick={() => cancel(a)} className="text-red-500 text-xs font-semibold">Cancel</button>
                  )}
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
          <form onSubmit={save} className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b"><h3 className="font-bold text-lg">Issue Advance</h3>
              <button type="button" onClick={() => setForm(null)}><X /></button></div>
            <div className="p-4 space-y-3 text-sm">
              <label className="block">Employee *
                <select className={input} value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                  <option value="">-</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </select></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">Amount (Rs.) *<input type="number" step="0.01" min="1" className={input} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
                <label className="block">Monthly installment *<input type="number" step="0.01" min="1" className={input} value={form.installment} onChange={(e) => setForm({ ...form, installment: e.target.value })} /></label>
              </div>
              <label className="block">Paid from *
                <select className={input} value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                  <option value="">-</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>)}
                </select></label>
              <label className="block">Date<input type="date" max={today()} className={input} value={form.issued_on} onChange={(e) => setForm({ ...form, issued_on: e.target.value })} /></label>
              <label className="block">Notes<input className={input} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Issue</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}