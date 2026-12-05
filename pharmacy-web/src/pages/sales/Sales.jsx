import { useEffect, useState } from 'react'
import { Search, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import Receipt from '../../components/Receipt'
import ReturnModal from '../../components/ReturnModal'
import DocPrint from '../../components/DocPrint'
import { returnDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const today = () => new Date().toLocaleDateString('en-CA')
const METHOD = { cash: 'Cash', card: 'Card', bank: 'Bank', other: 'Other' }

export default function Sales() {
  const can = useAuth((s) => s.can)

  const [from, setFrom] = useState(today())
  const [to, setTo] = useState(today())
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [terminalId, setTerminalId] = useState('')
  const [page, setPage] = useState(1)

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [summary, setSummary] = useState({ count: 0, total: 0, returns: 0, net: 0, by_terminal: [] })
  const [receipt, setReceipt] = useState(null)
  const [returning, setReturning] = useState(null)
  const [printDoc, setPrintDoc] = useState(null)
  const [msg, setMsg] = useState('')

  const load = () =>
    api.get('/sales', {
      params: {
        from: from || undefined, to: to || undefined, search,
        status: status || undefined, terminal_id: terminalId || undefined, page,
      },
    })
      .then((r) => {
        setRows(r.data.data)
        setMeta({ current_page: r.data.current_page, last_page: r.data.last_page })
        setSummary(r.data.summary)
      })
      .catch((ex) => setMsg(ex.response?.data?.message || 'Sales load වුණේ නැහැ.'))

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [from, to, search, status, terminalId, page])

  const open = (id) => api.get(`/sales/${id}`).then((r) => setReceipt(r.data))

  async function voidSale(sale) {
    const reason = prompt('Void කරන්න හේතුව? (stock එක ආපහු එකතු වෙනවා)')
    if (!reason) return
    try {
      const { data } = await api.post(`/sales/${sale.id}/void`, { reason })
      setReceipt(data)
      load()
    } catch (ex) {
      alert(ex.response?.data?.message || 'Void කරන්න බැරි වුණා.')
    }
  }

  // Return සාර්ථක වුණාම: sale එක අලුත් කරලා, return note එක print කරන්න
  async function onReturned(ret) {
    const saleId = returning.id
    setReturning(null)
    try { setReceipt((await api.get(`/sales/${saleId}`)).data) } catch { /* ignore */ }
    load()
    setPrintDoc(returnDoc(ret))
  }

  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Sales</h1>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Sales: <b>{summary.count}</b></div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Total: <b>{money(summary.total)}</b></div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm text-red-600">Returns: <b>- {money(summary.returns)}</b></div>
        <div className="bg-blue-700 text-white rounded-xl px-4 py-2 text-sm">Net: <b>{money(summary.net)}</b></div>
      </div>

      {summary.by_terminal?.length > 0 && (
        <div className="flex gap-3 flex-wrap">
          {summary.by_terminal.map((t) => (
            <button key={t.terminal_id ?? 'x'} disabled={!t.terminal_id}
              onClick={() => { setTerminalId(String(terminalId) === String(t.terminal_id) ? '' : String(t.terminal_id)); setPage(1) }}
              className={`bg-white border rounded-xl px-4 py-2 text-sm text-left ${
                String(terminalId) === String(t.terminal_id) ? 'border-blue-500 ring-1 ring-blue-500' : ''}`}>
              <div className="font-semibold">{t.name} <span className="text-xs text-slate-400">({t.code})</span></div>
              <div className="text-xs text-slate-500">{t.count} bills · {money(t.total)}</div>
            </button>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center text-sm">
        <label className="flex items-center gap-2">From
          <input type="date" value={from} onChange={reset(setFrom)} className="border rounded-lg p-2" /></label>
        <label className="flex items-center gap-2">To
          <input type="date" value={to} onChange={reset(setTo)} className="border rounded-lg p-2" /></label>
        <div className="flex items-center gap-2 border rounded-xl px-3 py-2 flex-1 min-w-[180px]">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={reset(setSearch)} placeholder="Invoice no..." className="w-full outline-none" />
        </div>
        <select value={terminalId} onChange={reset(setTerminalId)} className="border rounded-xl px-3 py-2">
          <option value="">All terminals</option>
          {summary.by_terminal?.filter((t) => t.terminal_id).map((t) => (
            <option key={t.terminal_id} value={t.terminal_id}>{t.name}</option>
          ))}
        </select>
        <select value={status} onChange={reset(setStatus)} className="border rounded-xl px-3 py-2">
          <option value="">All status</option>
          <option value="completed">Completed</option>
          <option value="voided">Voided</option>
        </select>
      </div>
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Invoice', 'Date / Time', 'Terminal', 'Cashier', 'Items', 'Payment', 'Total', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-slate-400">No sales.</td></tr>}
            {rows.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{s.invoice_no}</td>
                <td className="p-3">{new Date(s.created_at).toLocaleString()}</td>
                <td className="p-3">{s.terminal?.name || '-'}</td>
                <td className="p-3">{s.cashier?.name || '-'}</td>
                <td className="p-3">{s.items_count}</td>
                <td className="p-3">{METHOD[s.payment_method] || s.payment_method}</td>
                <td className="p-3 font-medium">{money(s.total)}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                    s.status === 'voided' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {s.status}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => open(s.id)} className="text-blue-600"><Eye size={16} /></button>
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

      {receipt && (
        <Receipt
          sale={receipt}
          onClose={() => setReceipt(null)}
          onVoid={can('pos.sale.void') ? voidSale : undefined}
          onReturn={can('pos.sale.refund') ? (s) => setReturning(s) : undefined}
        />
      )}

      {returning && <ReturnModal sale={returning} onClose={() => setReturning(null)} onDone={onReturned} />}
      {printDoc && <DocPrint doc={printDoc} onClose={() => setPrintDoc(null)} />}
    </div>
  )
}