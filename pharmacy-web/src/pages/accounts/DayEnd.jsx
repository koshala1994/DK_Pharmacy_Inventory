import { useCallback, useEffect, useState } from 'react'
import { Eye, Printer, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { dayEndDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

function Row({ label, value, sign, bold, dim }) {
  return (
    <div className={`flex justify-between py-1 ${bold ? 'font-bold border-t mt-1 pt-2' : ''} ${dim ? 'text-slate-400' : ''}`}>
      <span>{label}</span><span>{sign}{money(Math.abs(value))}</span>
    </div>
  )
}

function CloseTab({ onClosed }) {
  const [p, setP] = useState(null)
  const [cashId, setCashId] = useState('')
  const [bankId, setBankId] = useState('')
  const [counted, setCounted] = useState('')
  const [notes, setNotes] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => api.get('/accounts/day-end/preview').then((r) => {
    setP(r.data)
    setCashId((c) => c || String(r.data.accounts.find((a) => a.type === 'cash')?.id ?? ''))
    setBankId((b) => b || String(r.data.accounts.find((a) => a.type === 'bank')?.id ?? ''))
    setErr('')
  }).catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [])
  useEffect(() => { load() }, [load])

  if (!p) return <div className="text-slate-500 p-6">{err || 'Loading...'}</div>

  const s = p.summary
  const cash = p.accounts.find((a) => String(a.id) === String(cashId))
  const expectedBal = cash ? Number(cash.balance) + s.expected_cash : 0
  const variance = counted === '' ? 0 : Number(counted) - expectedBal

  async function close(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const { data } = await api.post('/accounts/day-end/close', {
        cash_account_id: cashId, bank_account_id: bankId || null, counted_cash: Number(counted),
        expected_cash: s.expected_cash, bank_net: s.bank_net, notes: notes || null,
      })
      setCounted(''); setNotes('')
      onClosed(data)
      load()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Close කරන්න බැරි වුණා.')
    } finally { setBusy(false) }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'
  const cashAccs = p.accounts.filter((a) => a.type === 'cash')
  const bankAccs = p.accounts.filter((a) => a.type === 'bank')

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="bg-white border rounded-2xl p-4 text-sm">
        <div className="font-semibold mb-1">මේ කාලය ({s.sales_count} sales)</div>
        <div className="text-xs text-slate-500 mb-3">
          {fmt(p.from)} → {fmt(p.to)}{p.first_close && ' · (පළවෙනි close: අද 00:00 ඉඳන්)'}
        </div>
        <Row label="Cash sales" value={s.cash_sales} sign="+ " />
        <Row label="Customer payments (cash)" value={s.customer_cash} sign="+ " />
        <Row label="Voided sales (cash)" value={s.void_cash} sign="− " />
        <Row label="Refunds (cash)" value={s.cash_refunds} sign="− " />
        <Row label="Net cash this period" value={s.expected_cash} sign={s.expected_cash < 0 ? '− ' : ''} bold />
        <div className="mt-4" />
        <Row label="Card sales" value={s.card_sales} />
        <Row label="Bank sales" value={s.bank_sales} />
        <Row label="Other sales" value={s.other_sales} />
        <Row label="Customer payments (card / bank)" value={s.customer_other} sign="+ " />
        <Row label="Voids + refunds (card / bank)" value={s.void_other + s.other_refunds} sign="− " />
        <Row label="Card / bank net" value={s.bank_net} bold />
        <Row label="Credit sales (cash නෙවෙයි, receivable)" value={s.credit_sales} dim />
      </div>

      <form onSubmit={close} className="bg-white border rounded-2xl p-4 text-sm space-y-3">
        <div className="font-semibold">Cash up</div>
        {cashAccs.length === 0 && <div className="bg-amber-50 text-amber-800 rounded-lg p-2">Cash account එකක් නැහැ. Accounts page එකෙන් හදන්න.</div>}
        <label className="block">Cash account *
          <select className={input} value={cashId} onChange={(e) => setCashId(e.target.value)}>
            <option value="">-</option>{cashAccs.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></label>
        <label className="block">Card / bank receipts post කරන Bank account {Math.abs(s.bank_net) > 0.004 && '*'}
          <select className={input} value={bankId} onChange={(e) => setBankId(e.target.value)}>
            <option value="">-</option>{bankAccs.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></label>

        <div className="bg-slate-50 rounded-xl p-3 space-y-1">
          <div className="flex justify-between"><span>Account balance (දැන්)</span><b>{money(cash?.balance)}</b></div>
          <div className="flex justify-between"><span>+ Net cash this period</span><b>{money(s.expected_cash)}</b></div>
          <div className="flex justify-between border-t pt-1"><span>System expects in drawer</span><b>{money(expectedBal)}</b></div>
        </div>

        <label className="block">ගණන් කරපු cash (drawer එකේ තියෙන මුළු ගාණ) *
          <input type="number" step="0.01" min="0" className={input + ' text-right text-lg font-semibold'} value={counted}
                 onChange={(e) => setCounted(e.target.value)} placeholder="0.00" />
        </label>
        {counted !== '' && (
          <div className={`rounded-lg p-2 font-semibold ${Math.abs(variance) < 0.005 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            Variance: {variance > 0 ? '+' : variance < 0 ? '− ' : ''}{money(Math.abs(variance))}
            {Math.abs(variance) >= 0.005 && (variance > 0 ? ' (over)' : ' (short)')}
          </div>
        )}
        <label className="block">Notes {Math.abs(variance) >= 0.005 && <span className="text-red-600">* (variance හේතුව)</span>}
          <input className={input} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
        <button disabled={busy || !cashId || counted === ''}
          className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white rounded-xl py-3 font-semibold">
          {busy ? 'Closing...' : 'Close day / shift'}
        </button>
        <div className="text-xs text-slate-500">Close කරාම ඉහත cash / bank ගාණ accounts වලට post වෙනවා. ඊළඟ close එක මේ වෙලාවෙන් පස්සේ ඉඳන්.</div>
      </form>
    </div>
  )
}

function History({ onPrint }) {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)

  useEffect(() => {
    api.get('/accounts/day-end', { params: { page } })
      .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }) }).catch(() => {})
  }, [page])

  const open = (id) => api.get(`/accounts/day-end/${id}`).then((r) => setView(r.data))

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Close no', 'Date', 'Period', 'Net cash', 'Counted', 'Variance', 'By', ''].map((h) => <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">Close කරපු දවසක් නැහැ.</td></tr>}
            {rows.map((d) => (
              <tr key={d.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{d.close_no}</td>
                <td className="p-3">{d.business_date}</td>
                <td className="p-3 text-xs">{fmt(d.period_from)}<br />→ {fmt(d.period_to)}</td>
                <td className="p-3">{money(d.expected_cash)}</td>
                <td className="p-3">{money(d.counted_cash)}</td>
                <td className={`p-3 font-medium ${Number(d.variance) < 0 ? 'text-red-600' : Number(d.variance) > 0 ? 'text-amber-700' : ''}`}>{money(d.variance)}</td>
                <td className="p-3">{d.closer?.name || '-'}</td>
                <td className="p-3"><button onClick={() => open(d.id)} className="text-blue-600"><Eye size={16} /></button></td>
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

      {view && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
              <h3 className="font-bold text-lg">{view.close_no}</h3><button onClick={() => setView(null)}><X /></button></div>
            <div className="p-4 text-sm">
              <div className="text-xs text-slate-500 mb-2">{fmt(view.period_from)} → {fmt(view.period_to)} · {view.closer?.name}</div>
              <Row label="Cash sales" value={view.cash_sales} sign="+ " />
              <Row label="Customer payments (cash)" value={view.customer_cash} sign="+ " />
              <Row label="Voids (cash)" value={view.void_cash} sign="− " />
              <Row label="Refunds (cash)" value={view.cash_refunds} sign="− " />
              <Row label="Net cash" value={view.expected_cash} bold />
              <Row label="Card + bank + other sales" value={Number(view.card_sales) + Number(view.bank_sales) + Number(view.other_sales)} />
              <Row label="Card / bank net (posted)" value={view.bank_net} bold />
              <Row label="Credit sales" value={view.credit_sales} dim />
              <div className="mt-3" />
              <Row label="Cash balance before" value={view.cash_balance_before} />
              <Row label="Counted cash" value={view.counted_cash} />
              <Row label="Variance" value={view.variance} sign={Number(view.variance) < 0 ? '− ' : Number(view.variance) > 0 ? '+ ' : ''} bold />
              {view.notes && <div className="mt-2 bg-slate-50 rounded-lg p-2">Notes: {view.notes}</div>}
              <button onClick={() => onPrint(view)} className="mt-4 flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700">
                <Printer size={16} /> Print</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function DayEnd() {
  const can = useAuth((s) => s.can)
  const [tab, setTab] = useState(can('accounts.dayend.close') ? 'close' : 'history')
  const [doc, setDoc] = useState(null)
  const [key, setKey] = useState(0)

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Day End / Cash Up</h1>
        <p className="text-sm text-slate-500">අන්තිම close එකේ ඉඳන් POS cash / card / bank, voids, returns, customer payments ගණන් කරලා accounts වලට post කරනවා.</p>
      </div>
      <div className="flex border-b text-sm">
        {[...(can('accounts.dayend.close') ? [['close', 'Close now']] : []), ['history', 'History']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-5 py-2.5 font-medium ${tab === k ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>{l}</button>
        ))}
      </div>

      {tab === 'close' && <CloseTab onClosed={(d) => { setDoc(dayEndDoc(d)); setKey((k) => k + 1) }} />}
      {tab === 'history' && <History key={key} onPrint={(d) => setDoc(dayEndDoc(d))} />}
      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}