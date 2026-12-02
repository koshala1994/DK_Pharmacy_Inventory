import { useEffect, useState } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const daysTo = (d) => Math.ceil((new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000)

function ExpiryBadge({ date }) {
  const d = daysTo(date)
  if (d < 0) return <span className="rounded-full px-2 py-0.5 text-xs bg-red-100 text-red-700 font-medium">Expired</span>
  if (d <= 90) return <span className="rounded-full px-2 py-0.5 text-xs bg-amber-100 text-amber-800 font-medium">{d} days left</span>
  return <span className="rounded-full px-2 py-0.5 text-xs bg-green-100 text-green-700 font-medium">{d} days</span>
}

export default function Stock() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [empty, setEmpty] = useState(false)
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/inventory/batches', {
        params: { search, status: status || undefined, include_empty: empty || undefined, page },
      }).then((r) => {
        setRows(r.data.data)
        setMeta({ current_page: r.data.current_page, last_page: r.data.last_page, total: r.data.total })
      })
    }, 300)
    return () => clearTimeout(t)
  }, [search, status, empty, page])

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Stock (by batch)</h1>
        <p className="text-sm text-slate-500">{meta.total} batches</p>
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={18} className="text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                 placeholder="Search product, code, batch no..." className="w-full outline-none" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="border rounded-xl px-3 py-2">
          <option value="">All expiry</option>
          <option value="expired">Expired</option>
          <option value="soon">Expiring in 90 days</option>
          <option value="ok">Safe (90+ days)</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={empty} onChange={(e) => { setEmpty(e.target.checked); setPage(1) }} />
          Show empty batches
        </label>
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Product', 'Batch', 'Expiry', 'Cost', 'Selling', 'Qty'].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-slate-400">No stock found.</td></tr>}
            {rows.map((b) => (
              <tr key={b.id} className="border-t">
                <td className="p-3">
                  <div className="font-medium">{b.product.name} {b.product.strength}</div>
                  <div className="text-xs text-slate-500">{b.product.code} · {b.product.dosage_form}</div>
                </td>
                <td className="p-3">{b.batch_no}</td>
                <td className="p-3">
                  <div>{b.expiry_date}</div>
                  <ExpiryBadge date={b.expiry_date} />
                </td>
                <td className="p-3">{money(b.cost_price)}</td>
                <td className="p-3 font-medium">{money(b.selling_price)}</td>
                <td className="p-3 font-semibold">{b.qty_on_hand}</td>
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
    </div>
  )
}