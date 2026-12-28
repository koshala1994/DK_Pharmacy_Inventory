import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Eye, X, Printer, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { adjustmentDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

export const REASON_LABEL = {
  count: 'Stock take correction', damaged: 'Damaged', expired: 'Expired write-off',
  lost: 'Lost / Theft', found: 'Found / Surplus', sample: 'Free sample / Internal use', other: 'Other',
}

function ViewModal({ adj, onClose, onPrint }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-bold text-lg">{adj.adj_no}</h3>
          <button onClick={onClose}><X /></button>
        </div>
        <div className="p-4 space-y-3 text-sm">
          <div className="grid md:grid-cols-2 gap-2">
            <div>Reason: <b>{REASON_LABEL[adj.reason]}</b></div>
            <div>Mode: <b>{adj.mode === 'count' ? 'Count (stock take)' : 'Change (+/−)'}</b></div>
            <div>Date: {fmt(adj.created_at)}</div>
            <div>By: {adj.user?.name || '-'}</div>
            {adj.notes && <div className="md:col-span-2">Notes: {adj.notes}</div>}
          </div>

          <div className="border rounded-xl overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>{['Product', 'Batch', 'Before', 'After', 'Diff', 'Value'].map((h) => (
                  <th key={h} className="text-left p-2.5 font-semibold">{h}</th>))}</tr>
              </thead>
              <tbody>
                {adj.items.map((i) => (
                  <tr key={i.id} className="border-t">
                    <td className="p-2.5">
                      <div className="font-medium">{i.product_name} {i.strength}</div>
                      {i.note && <div className="text-xs text-slate-500">{i.note}</div>}
                    </td>
                    <td className="p-2.5">{i.batch_no}<div className="text-xs text-slate-400">{i.expiry_date}</div></td>
                    <td className="p-2.5">{i.qty_before}</td>
                    <td className="p-2.5">{i.qty_after}</td>
                    <td className={`p-2.5 font-semibold ${i.qty_diff < 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {i.qty_diff > 0 ? `+${i.qty_diff}` : i.qty_diff}
                    </td>
                    <td className={`p-2.5 ${i.qty_diff < 0 ? 'text-red-600' : ''}`}>{money(i.qty_diff * Number(i.cost_price))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <div>Value impact (cost): <b className={Number(adj.value_impact) < 0 ? 'text-red-600' : ''}>{money(adj.value_impact)}</b></div>
            <button onClick={onPrint} className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700">
              <Printer size={16} /> Print
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Adjustments() {
  const navigate = useNavigate()
  const can = useAuth((s) => s.can)

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [reason, setReason] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)
  const [doc, setDoc] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/adjustments', { params: { reason: reason || undefined, from: from || undefined, to: to || undefined, page } })
      .then((r) => {
        setRows(r.data.data)
        setMeta({ current_page: r.data.current_page, last_page: r.data.last_page })
        setErr('')
      })
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  }, [reason, from, to, page])

  const open = (id) => api.get(`/adjustments/${id}`).then((r) => setView(r.data))
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Stock Adjustments</h1>
        {can('inventory.adjustment.create') && (
          <button onClick={() => navigate('/inventory/adjustments/new')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Adjustment
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center text-sm">
        <select value={reason} onChange={reset(setReason)} className="border rounded-xl px-3 py-2">
          <option value="">All reasons</option>
          {Object.entries(REASON_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label className="flex items-center gap-2">From
          <input type="date" value={from} onChange={reset(setFrom)} className="border rounded-lg p-2" /></label>
        <label className="flex items-center gap-2">To
          <input type="date" value={to} onChange={reset(setTo)} className="border rounded-lg p-2" /></label>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Adj No', 'Date', 'Reason', 'Mode', 'By', 'Items', 'Value impact', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">No adjustments.</td></tr>}
            {rows.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{a.adj_no}</td>
                <td className="p-3">{fmt(a.created_at)}</td>
                <td className="p-3">{REASON_LABEL[a.reason]}</td>
                <td className="p-3 capitalize">{a.mode}</td>
                <td className="p-3">{a.user?.name || '-'}</td>
                <td className="p-3">{a.items_count}</td>
                <td className={`p-3 font-medium ${Number(a.value_impact) < 0 ? 'text-red-600' : ''}`}>{money(a.value_impact)}</td>
                <td className="p-3 text-right">
                  <button onClick={() => open(a.id)} className="text-blue-600"><Eye size={16} /></button>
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

      {view && <ViewModal adj={view} onClose={() => setView(null)} onPrint={() => setDoc(adjustmentDoc(view))} />}
      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}