import { useCallback, useEffect, useState } from 'react'
import { X, Eye } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { supplierPaymentDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')

function SupplierModal({ id, onClose, onChanged }) {
  const can = useAuth((s) => s.can)
  const [d, setD] = useState(null)
  const [accounts, setAccounts] = useState([])
  const [pay, setPay] = useState(null)       // { amount, method, account_id, reference, notes, paid_date, alloc }
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [doc, setDoc] = useState(null)

  const load = useCallback(() => api.get(`/accounts/payables/suppliers/${id}`).then((r) => setD(r.data))
    .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [id])

  useEffect(() => {
    load()
    api.get('/accounts').then((r) => setAccounts(r.data.accounts.filter((a) => a.is_active))).catch(() => {})
  }, [load])

  const startPay = (amount, alloc = null) => {
    setErr('')
    setPay({ amount: Number(amount).toFixed(2), method: 'bank', account_id: '', reference: '', notes: '', paid_date: today(), alloc })
  }

  async function submit(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const { data } = await api.post('/accounts/payables/pay', {
        supplier_id: id, account_id: pay.account_id, amount: Number(pay.amount), method: pay.method,
        reference: pay.reference || null, notes: pay.notes || null, paid_date: pay.paid_date,
        allocations: pay.alloc ? [{ purchase_id: pay.alloc, amount: Number(pay.amount) }] : undefined,
      })
      setPay(null)
      setDoc(supplierPaymentDoc(data))
      load(); onChanged()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Payment save වුණේ නැහැ.')
    } finally { setBusy(false) }
  }

  if (!d) return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 text-slate-500">{err || 'Loading...'} <button onClick={onClose} className="ml-4 underline">Close</button></div>
    </div>
  )

  const s = d.supplier
  const input = 'w-full border rounded-lg p-2 mt-1'
  const accOptions = accounts.filter((a) => (pay?.method === 'cash' ? a.type === 'cash' : pay?.method === 'other' ? true : a.type === 'bank'))
  const chosen = accounts.find((a) => String(a.id) === String(pay?.account_id))

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <h3 className="font-bold text-lg">{s.name} <span className="text-sm font-normal text-slate-500">{s.phone}</span></h3>
          <button onClick={onClose}><X /></button>
        </div>
        <div className="p-4 space-y-4 text-sm">
          <div className="grid md:grid-cols-3 gap-3">
            <div className="border rounded-xl p-3">
              <div className="text-xs text-slate-500">Outstanding</div>
              <div className="text-2xl font-bold text-red-600">{money(d.outstanding)}</div>
            </div>
            <div className="border rounded-xl p-3 md:col-span-2">
              <div className="text-xs text-slate-500">Bank details</div>
              <div>{s.bank_name || '-'} {s.bank_branch ? `· ${s.bank_branch}` : ''}</div>
              <div>{s.account_name || '-'} · <b>{s.account_no || '-'}</b></div>
              <div className="text-xs text-slate-400">Terms: {s.payment_type === 'credit' ? `Credit ${s.credit_period_days || 0} days` : 'Cash'}</div>
            </div>
          </div>

          <div className="border rounded-xl overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>{['GRN', 'Invoice', 'Location', 'Date', 'Due', 'Total', 'Paid', 'Balance', ''].map((h) => <th key={h} className="text-left p-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {d.grns.length === 0 && <tr><td colSpan={9} className="p-6 text-center text-slate-400">ගෙවන්න තියෙන GRN නැහැ.</td></tr>}
                {d.grns.map((g) => (
                  <tr key={g.id} className="border-t">
                    <td className="p-2.5 font-semibold text-blue-700">{g.grn_no}</td>
                    <td className="p-2.5">{g.invoice_no || '-'}</td>
                    <td className="p-2.5">{g.location}</td>
                    <td className="p-2.5">{g.purchase_date}</td>
                    <td className="p-2.5 whitespace-nowrap">{g.due_date || '-'}
                      {g.overdue_days > 0 && <div className="text-xs text-red-600">{g.overdue_days}d overdue</div>}</td>
                    <td className="p-2.5">{money(g.total)}</td>
                    <td className="p-2.5">{money(g.paid)}</td>
                    <td className="p-2.5 font-semibold">{money(g.balance)}</td>
                    <td className="p-2.5">
                      {can('accounts.payable.pay') && (
                        <button onClick={() => startPay(g.balance, g.id)} className="text-blue-600 text-xs font-semibold whitespace-nowrap">Pay this</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {can('accounts.payable.pay') && d.outstanding > 0 && !pay && (
            <button onClick={() => startPay(d.outstanding)}
              className="bg-green-600 hover:bg-green-700 text-white rounded-xl px-5 py-2 font-semibold">Pay supplier (පරණම GRN එකෙන් පටන් අරන්)</button>
          )}

          {pay && (
            <form onSubmit={submit} className="border-2 border-green-300 bg-green-50/50 rounded-xl p-4 space-y-3">
              <div className="font-semibold">{pay.alloc ? 'තෝරපු GRN එකට ගෙවීම' : 'Supplier ට ගෙවීම (පරණම due date එකෙන් allocate වෙනවා)'}</div>
              <div className="grid md:grid-cols-3 gap-3">
                <label>Amount (Rs.) *
                  <input type="number" step="0.01" min="0.01" max={d.outstanding} className={input} value={pay.amount}
                         onChange={(e) => setPay({ ...pay, amount: e.target.value })} autoFocus /></label>
                <label>Method
                  <select className={input} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value, account_id: '' })}>
                    <option value="bank">Bank transfer</option><option value="cheque">Cheque</option>
                    <option value="cash">Cash</option><option value="other">Other</option>
                  </select></label>
                <label>Pay from account *
                  <select className={input} value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: e.target.value })}>
                    <option value="">-</option>
                    {accOptions.map((a) => <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>)}
                  </select></label>
                <label>{pay.method === 'cheque' ? 'Cheque no' : 'Reference'}
                  <input className={input} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} /></label>
                <label>Date
                  <input type="date" max={today()} className={input} value={pay.paid_date} onChange={(e) => setPay({ ...pay, paid_date: e.target.value })} /></label>
                <label>Notes
                  <input className={input} value={pay.notes} onChange={(e) => setPay({ ...pay, notes: e.target.value })} /></label>
              </div>
              {chosen && Number(pay.amount) > Number(chosen.balance) && (
                <div className="text-xs bg-amber-50 text-amber-800 rounded-lg p-2">
                  {chosen.name} account එකේ balance එක ({money(chosen.balance)}) මේ ගෙවීමට වඩා අඩුයි. (Day End නොකරපු sales නිසා වෙන්න පුළුවන්.)
                </div>
              )}
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPay(null)} className="px-4 py-2">Cancel</button>
                <button disabled={busy || !pay.account_id} className="bg-green-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                  {busy ? 'Saving...' : 'Pay & print voucher'}</button>
              </div>
            </form>
          )}
          {!pay && err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}

          <div>
            <div className="font-semibold mb-1">අන්තිම ගෙවීම්</div>
            <div className="border rounded-xl overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>{['Payment', 'Date', 'Method', 'Reference', 'Account', 'Amount'].map((h) => <th key={h} className="text-left p-2.5 font-semibold">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {d.payments.length === 0 && <tr><td colSpan={6} className="p-5 text-center text-slate-400">ගෙවීම් නැහැ.</td></tr>}
                  {d.payments.map((p) => (
                    <tr key={p.id} className="border-t">
                      <td className="p-2.5 font-mono text-xs">{p.payment_no}</td>
                      <td className="p-2.5">{p.paid_date}</td>
                      <td className="p-2.5 capitalize">{p.method}</td>
                      <td className="p-2.5">{p.reference || '-'}</td>
                      <td className="p-2.5">{p.account?.name}</td>
                      <td className="p-2.5 font-medium">{money(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}

export default function Payables() {
  const [data, setData] = useState({ suppliers: [], totals: { outstanding: 0, overdue: 0 } })
  const [open, setOpen] = useState(null)
  const [err, setErr] = useState('')

  const load = useCallback(() => api.get('/accounts/payables').then((r) => { setData(r.data); setErr('') })
    .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [])
  useEffect(() => { load() }, [load])

  const cell = (v, red) => <td className={`p-3 ${red && v > 0 ? 'text-red-600 font-medium' : ''}`}>{v > 0 ? money(v) : '-'}</td>

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Supplier Payables</h1>
          <p className="text-sm text-slate-500">Credit GRN වලින් supplier ලට ගෙවන්න තියෙන ගාණ සහ aging.</p>
        </div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Outstanding: <b>{money(data.totals.outstanding)}</b></div>
        <div className="bg-red-600 text-white rounded-xl px-4 py-2 text-sm">Overdue: <b>{money(data.totals.overdue)}</b></div>
      </div>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Supplier', 'GRNs', 'Not due', '1–30 days', '31–60 days', '60+ days', 'Outstanding', 'Next due', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {data.suppliers.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-slate-400">Supplier ලට ගෙවන්න කිසිවක් නැහැ.</td></tr>}
            {data.suppliers.map((s) => (
              <tr key={s.supplier_id} className="border-t hover:bg-slate-50 cursor-pointer" onClick={() => setOpen(s.supplier_id)}>
                <td className="p-3"><div className="font-medium">{s.name}</div><div className="text-xs text-slate-500">{s.phone}</div></td>
                <td className="p-3">{s.grn_count}</td>
                {cell(s.buckets.not_due)}{cell(s.buckets.d1_30, true)}{cell(s.buckets.d31_60, true)}{cell(s.buckets.d61_plus, true)}
                <td className="p-3 font-semibold">{money(s.outstanding)}</td>
                <td className="p-3">{s.next_due || '-'}</td>
                <td className="p-3"><Eye size={16} className="text-blue-600" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && <SupplierModal id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  )
}