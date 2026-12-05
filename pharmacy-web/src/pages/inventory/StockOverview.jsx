import { useEffect, useState } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useBranch } from '../../store/branch'

function Status({ here, reorder }) {
  if (here === 0) return <span className="rounded-full px-2 py-0.5 text-xs bg-red-100 text-red-700 font-medium">Out of stock</span>
  if (reorder > 0 && here <= reorder) return <span className="rounded-full px-2 py-0.5 text-xs bg-amber-100 text-amber-800 font-medium">Low</span>
  return <span className="rounded-full px-2 py-0.5 text-xs bg-green-100 text-green-700 font-medium">OK</span>
}

export default function StockOverview() {
  const branchId = useBranch((s) => s.branchId)

  const [rows, setRows] = useState([])
  const [locations, setLocations] = useState([])
  const [hereId, setHereId] = useState(null)
  const [search, setSearch] = useState('')
  const [stock, setStock] = useState('')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(() => {
    setLoading(true)
    const t = setTimeout(() => {
      api.get('/inventory/products', { params: { search, stock: stock || undefined, page } })
        .then((r) => {
          setRows(r.data.data)
          setLocations(r.data.locations)
          setHereId(r.data.here_id)
          setMeta({ current_page: r.data.current_page, last_page: r.data.last_page, total: r.data.total })
          setErr('')
        })
        .catch((ex) => setErr(`Load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`))
        .finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(t)
  }, [search, stock, page, branchId])

  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Stock by Product</h1>
        <p className="text-sm text-slate-500">
          {meta.total} products. හැම product එකක්ම හැම location එකකම පෙනෙනවා (stock නැති තැන 0). අලුත් product එකක් හැදුවාම ඉබේම එනවා.
        </p>
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={18} className="text-slate-400" />
          <input value={search} onChange={reset(setSearch)} placeholder="Search name, generic, code, barcode..."
                 className="w-full outline-none" />
        </div>
        <select value={stock} onChange={reset(setStock)} className="border rounded-xl px-3 py-2 text-sm">
          <option value="">මේ location එකේ: All</option>
          <option value="in">Stock තියෙන</option>
          <option value="zero">Stock නැති (0)</option>
          <option value="low">Low stock (reorder level එකට)</option>
        </select>
      </div>

      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3 font-semibold">Product</th>
              {locations.map((l) => (
                <th key={l.id}
                    className={`text-right p-3 font-semibold whitespace-nowrap ${l.id === hereId ? 'bg-blue-50 text-blue-800' : ''}`}>
                  {l.name}
                  <div className="text-[10px] font-normal text-slate-400">{l.type === 'warehouse' ? 'Warehouse' : 'Showroom'}{l.id === hereId ? ' · මේක' : ''}</div>
                </th>
              ))}
              <th className="text-right p-3 font-semibold">Total</th>
              <th className="text-left p-3 font-semibold whitespace-nowrap">මේ location එකේ</th>
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 && (
              <tr><td colSpan={locations.length + 3} className="p-10 text-center text-slate-400">Loading...</td></tr>
            )}
            {!loading && !err && rows.length === 0 && (
              <tr><td colSpan={locations.length + 3} className="p-10 text-center text-slate-400">Products නැහැ.</td></tr>
            )}
            {rows.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3">
                  <div className="font-medium">{p.name} {p.strength}</div>
                  <div className="text-xs text-slate-500">{p.code} · {p.dosage_form}</div>
                </td>
                {p.locations.map((l) => (
                  <td key={l.id}
                      className={`p-3 text-right ${l.id === hereId ? 'bg-blue-50/60' : ''} ${
                        l.id === hereId && l.qty === 0 ? 'text-red-600' : ''}`}>
                    {l.qty > 0 ? <b>{l.qty}</b> : <span className="text-slate-300">0</span>}
                  </td>
                ))}
                <td className="p-3 text-right font-semibold">{p.total}</td>
                <td className="p-3"><Status here={p.here} reorder={p.reorder_level} /></td>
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