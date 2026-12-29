import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, HandCoins, SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { paymentDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

const TYPE = {
  sale_credit: 'Credit sale', payment: 'Payment received', sale_void: 'Sale voided',
  sale_return: 'Return (to account)', adjustment: 'Adjustment', dist_invoice: 'Distribution invoice',
  dist_return: 'Distribution return',
}

export default function CustomerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const can = useAuth((s) => s.can)

  const [data, setData] = useState(null)               // { customer, sales }
  const [ledger, setLedger] = useState({ data: [], current_page: 1, last_page: 1 })
  const [page, setPage] = useState(1)
  const [tab, setTab] = useState('ledger')
  const [pay, setPay] = useState(null)
  const [adj, setAdj] = useState(null)
  const [doc, setDoc] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const loadCustomer = useCallback(() =>
    api.get(`/customers/${id}`).then((r) => setData(r.data))
      .catch((ex) => setErr(ex.response?.data?.message || 'Customer load වුණේ නැහැ.')), [id])

  const loadLedger = useCallback(() =>
    api.get(`/customers/${id}/ledger`, { params: { page } }).then((r) => setLedger(r.data)).catch(() => {}), [id, page])

  useEffect(() => { loadCustomer() }, [loadCustomer])
  useEffect(() => { loadLedger() }, [loadLedger])

  const refresh = () => { loadCustomer(); loadLedger() }

  async function submitPayment(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const { data: p } = await api.post(`/customers/${id}/payments`, pay)
      setPay(null)
      setDoc(paymentDoc(p))
      refresh()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Payment save වුණේ නැහැ.')
    } finally {
      setBusy(false)
    }
  }

  async function submitAdjust(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await api.post(`/customers/${id}/adjust`, adj)
      setAdj(null)
      refresh()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Adjust කරන්න බැරි වුණා.')
    } finally {
      setBusy(false)
    }
  }

  if (!data) return <div className="p-6 text-slate-500">{err || 'Loading...'}</div>

  const c = data.customer
  const bal = Number(c.balance)
  const limit = Number(c.credit_limit)
  const available = c.credit_allowed && limit > 0 ? Math.max(0, limit - bal) : null
  const input = 'w-full border rounded-lg p-2 mt-1'

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={() => navigate('/customers')} className="border rounded-xl p-2 text-slate-600"><ArrowLeft size={18} /></button>
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">{c.name} <span className="text-sm font-mono text-slate-400">{c.code}</span></h1>
          <div className="text-sm text-slate-500">
            {c.phone || 'No phone'}{c.address ? ` · ${c.address}` : ''}{!c.is_active && ' · Inactive'}
          </div>
        </div>
        {can('customers.payment.receive') && (
          <button onClick={() => { setErr(''); setPay({ amount: bal > 0 ? bal.toFixed(2) : '', method: 'cash', reference: '', notes: '' }) }}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white rounded-xl px-4 py-2 font-semibold">
            <HandCoins size={18} /> Receive payment
          </button>
        )}
        {can('customers.customer.edit') && (
          <button onClick={() => { setErr(''); setAdj({ amount: '', reason: '' }) }}
            className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700">
            <SlidersHorizontal size={16} /> Adjust balance
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-4 gap-3">
        <div className="bg-white border rounded-2xl p-4">
          <div className="text-xs text-slate-500">{bal < 0 ? 'Advance (customer ට ආපහු)' : 'Balance due'}</div>
          <div className={`text-2xl font-bold ${bal > 0 ? 'text-red-600' : bal < 0 ? 'text-green-700' : ''}`}>{money(Math.abs(bal))}</div>
        </div>
        <div className="bg-white border rounded-2xl p-4">
          <div className="text-xs text-slate-500">Credit</div>
          <div className="text-lg font-semibold">{c.credit_allowed ? 'Allowed' : 'Not allowed'}</div>
          <div className="text-xs text-slate-500">{c.credit_allowed && `${c.credit_days || 0} days`}</div>
        </div>
        <div className="bg-white border rounded-2xl p-4">
          <div className="text-xs text-slate-500">Credit limit</div>
          <div className="text-lg font-semibold">{c.credit_allowed ? (limit > 0 ? money(limit) : 'No limit') : '-'}</div>
        </div>
        <div className="bg-white border rounded-2xl p-4">
          <div className="text-xs text-slate-500">Available credit</div>
          <div className="text-lg font-semibold">{available === null ? '-' : money(available)}</div>
        </div>
      </div>

      <div className="flex border-b text-sm">
        {[['ledger', 'Ledger'], ['sales', 'Recent sales']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-5 py-2.5 font-medium ${tab === k ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>{l}</button>
        ))}
      </div>

      {tab === 'ledger' && (
        <>
          <div className="bg-white rounded-2xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>{['Date', 'Type', 'Ref', 'Location', 'By', 'Amount', 'Balance'].map((h) => (
                  <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
              </thead>
              <tbody>
                {ledger.data.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-slate-400">Transactions නැහැ.</td></tr>}
                {ledger.data.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3 whitespace-nowrap">{fmt(r.created_at)}</td>
                    <td className="p-3">
                      {TYPE[r.type] || r.type}
                      {r.notes && <div className="text-xs text-slate-400">{r.notes}</div>}
                    </td>
                    <td className="p-3 font-mono text-xs">{r.ref_no || '-'}</td>
                    <td className="p-3">{r.branch?.name || '-'}</td>
                    <td className="p-3">{r.user?.name || '-'}</td>
                    <td className={`p-3 font-medium whitespace-nowrap ${Number(r.amount) > 0 ? 'text-red-600' : 'text-green-700'}`}>
                      {Number(r.amount) > 0 ? '+' : '−'} {money(Math.abs(r.amount))}
                    </td>
                    <td className="p-3 font-semibold whitespace-nowrap">{money(r.balance_after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-end gap-3 text-sm">
            <span className="text-slate-500">Page {ledger.current_page} of {ledger.last_page}</span>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronLeft size={16} /></button>
            <button disabled={page >= ledger.last_page} onClick={() => setPage(page + 1)} className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronRight size={16} /></button>
          </div>
        </>
      )}

      {tab === 'sales' && (
        <div className="bg-white rounded-2xl border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Invoice', 'Date', 'Location', 'Total', 'On credit', 'Status'].map((h) => (
                <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
            </thead>
            <tbody>
              {data.sales.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-slate-400">Sales නැහැ.</td></tr>}
              {data.sales.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-3 font-semibold text-blue-700">{s.invoice_no}</td>
                  <td className="p-3">{fmt(s.created_at)}</td>
                  <td className="p-3">{s.branch?.name || '-'}</td>
                  <td className="p-3">{money(s.total)}</td>
                  <td className="p-3">{Number(s.credit_amount) > 0 ? money(s.credit_amount) : '-'}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                      s.status === 'voided' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{s.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Receive payment */}
      {pay && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={submitPayment} className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">Receive payment</h3>
              <button type="button" onClick={() => setPay(null)}><X /></button>
            </div>
            <div className="p-4 space-y-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-2">දැනට හිඟය: <b>{money(bal)}</b></div>
              <label className="block">Amount (Rs.) *
                <input type="number" step="0.01" min="0.01" className={input} value={pay.amount} autoFocus
                       onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
              </label>
              {Number(pay.amount) > bal && bal >= 0 && (
                <div className="text-xs bg-amber-50 text-amber-800 rounded-lg p-2">
                  හිඟයට වඩා වැඩියි, ඉතිරිය advance (customer ට ආපහු ගෙවන) ලෙස save වෙනවා.
                </div>
              )}
              <label className="block">Method
                <select className={input} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                  <option value="cash">Cash</option><option value="card">Card</option>
                  <option value="bank">Bank transfer</option><option value="other">Other</option>
                </select>
              </label>
              <label className="block">Reference
                <input className={input} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })}
                       placeholder="cheque no / transfer ref (optional)" />
              </label>
              <label className="block">Notes
                <input className={input} value={pay.notes} onChange={(e) => setPay({ ...pay, notes: e.target.value })} />
              </label>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setPay(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                {busy ? 'Saving...' : 'Save & print receipt'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Adjust balance */}
      {adj && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={submitAdjust} className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">Adjust balance</h3>
              <button type="button" onClick={() => setAdj(null)}><X /></button>
            </div>
            <div className="p-4 space-y-3 text-sm">
              <div className="text-xs text-slate-500">
                Opening balance (පරණ හිඟ) දාන්න, නැත්නම් write-off කරන්න. <b>+ ගාණ</b> හිඟය වැඩි කරනවා, <b>− ගාණ</b> අඩු කරනවා.
              </div>
              <label className="block">Amount (+ / −) *
                <input type="number" step="0.01" className={input} value={adj.amount} autoFocus
                       onChange={(e) => setAdj({ ...adj, amount: e.target.value })} placeholder="e.g. 15000 or -2500" />
              </label>
              <label className="block">Reason *
                <input className={input} value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })}
                       placeholder="e.g. Opening balance from old book" />
              </label>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setAdj(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}