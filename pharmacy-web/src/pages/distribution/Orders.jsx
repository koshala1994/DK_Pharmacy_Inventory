import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Eye, Printer, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { deliverySheetDoc } from '../../lib/printDocs'
import OrderModal from './OrderModal'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const fmt = (d) => (d ? new Date(d).toLocaleDateString() : '-')

export const STATUS = {
  pending: ['Pending', 'bg-amber-100 text-amber-800'],
  dispatched: ['Dispatched', 'bg-sky-100 text-sky-700'],
  delivered: ['Delivered', 'bg-green-100 text-green-700'],
  cancelled: ['Cancelled', 'bg-slate-200 text-slate-600'],
  returned: ['Returned', 'bg-red-100 text-red-700'],
}
const TABS = [['', 'All'], ['pending', 'Pending'], ['dispatched', 'Dispatched'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['returned', 'Returned']]

export default function Orders() {
  const navigate = useNavigate()
  const can = useAuth((s) => s.can)

  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [routeId, setRouteId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [summary, setSummary] = useState({})
  const [routes, setRoutes] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [openId, setOpenId] = useState(null)
  const [doc, setDoc] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/distribution/routes').then((r) => setRoutes(r.data)).catch(() => {})
    api.get('/distribution/vehicles').then((r) => setVehicles(r.data)).catch(() => {})
  }, [])

  const params = () => ({
    status: status || undefined, from: from || undefined, to: to || undefined,
    route_id: routeId || undefined, vehicle_id: vehicleId || undefined, search: search || undefined,
  })

  const load = () =>
    api.get('/distribution/orders', { params: { ...params(), page } })
      .then((r) => {
        setRows(r.data.data)
        setMeta({ current_page: r.data.current_page, last_page: r.data.last_page })
        setSummary(r.data.summary || {})
        setErr('')
      })
      .catch((ex) => setErr(`Load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`))

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [status, from, to, routeId, vehicleId, search, page])

  async function printSheet() {
    try {
      const { data } = await api.get('/distribution/orders', { params: { ...params(), status: 'dispatched', per_page: 200 } })
      if (!data.data.length) return alert('Dispatch කරපු (deliver කරන්න තියෙන) orders නැහැ.')
      const r = routes.find((x) => String(x.id) === String(routeId))
      const v = vehicles.find((x) => String(x.id) === String(vehicleId))
      const label = [r?.name, v?.reg_no, from || to ? `${from || '...'} → ${to || '...'}` : ''].filter(Boolean).join(' · ')
      setDoc(deliverySheetDoc(data.data, label))
    } catch (ex) {
      alert(ex.response?.data?.message || 'Delivery sheet එක load වුණේ නැහැ.')
    }
  }

  const reset = (fn) => (e) => { fn(e.target.value); setPage(1) }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Distribution Orders</h1>
          <p className="text-sm text-slate-500">Order → Dispatch (stock අඩු වෙනවා, invoice) → Deliver.</p>
        </div>
        <button onClick={printSheet}
          className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700">
          <Printer size={16} /> Delivery sheet
        </button>
        {can('distribution.order.create') && (
          <button onClick={() => navigate('/distribution/orders/new')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Order
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {['pending', 'dispatched', 'delivered', 'cancelled', 'returned'].map((s) => (
          <button key={s} onClick={() => { setStatus(status === s ? '' : s); setPage(1) }}
            className={`bg-white border rounded-2xl p-3 text-left ${status === s ? 'border-blue-500 ring-1 ring-blue-500' : ''}`}>
            <div className="text-xs text-slate-500">{STATUS[s][0]}</div>
            <div className="text-xl font-bold">{summary[s]?.count ?? 0}</div>
            <div className="text-xs text-slate-500">{money(summary[s]?.total)}</div>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap items-center text-sm">
        <div className="flex gap-1">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => { setStatus(k); setPage(1) }}
              className={`px-3 py-1.5 rounded-lg border ${status === k ? 'bg-blue-600 border-blue-600 text-white' : 'text-slate-600'}`}>{l}</button>
          ))}
        </div>
        <label className="flex items-center gap-2">From <input type="date" value={from} onChange={reset(setFrom)} className="border rounded-lg p-2" /></label>
        <label className="flex items-center gap-2">To <input type="date" value={to} onChange={reset(setTo)} className="border rounded-lg p-2" /></label>
        <select value={routeId} onChange={reset(setRouteId)} className="border rounded-xl px-3 py-2">
          <option value="">All routes</option>
          {routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select value={vehicleId} onChange={reset(setVehicleId)} className="border rounded-xl px-3 py-2">
          <option value="">All vehicles</option>
          {vehicles.map((v) => <option key={v.id} value={v.id}>{v.reg_no}</option>)}
        </select>
        <div className="flex-1 min-w-[180px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={16} className="text-slate-400" />
          <input value={search} onChange={reset(setSearch)} placeholder="Order / invoice / customer..." className="w-full outline-none" />
        </div>
      </div>

      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Order', 'Invoice', 'Date', 'Customer', 'Route / Vehicle', 'Delivery', 'Items', 'Total', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={10} className="p-10 text-center text-slate-400">Orders නැහැ.</td></tr>}
            {rows.map((o) => (
              <tr key={o.id} className="border-t hover:bg-slate-50 cursor-pointer" onClick={() => setOpenId(o.id)}>
                <td className="p-3 font-semibold text-blue-700">{o.order_no}</td>
                <td className="p-3 font-mono text-xs">{o.invoice_no || '-'}</td>
                <td className="p-3">{fmt(o.created_at)}</td>
                <td className="p-3">
                  <div className="font-medium">{o.customer?.name}</div>
                  <div className="text-xs text-slate-500">{o.customer?.phone}</div>
                </td>
                <td className="p-3 text-xs">{o.route?.name || '-'}<div className="text-slate-400">{o.vehicle?.reg_no || ''}</div></td>
                <td className="p-3">{fmt(o.delivery_date)}</td>
                <td className="p-3">{o.items_count}</td>
                <td className="p-3 font-medium whitespace-nowrap">
                  {money(o.total)}
                  <div className="text-xs text-slate-400">{o.payment_type === 'credit' ? 'Credit' : 'COD'}</div>
                </td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[o.status]?.[1]}`}>{STATUS[o.status]?.[0]}</span>
                </td>
                <td className="p-3 text-right"><Eye size={16} className="text-blue-600 inline" /></td>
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

      {openId && <OrderModal id={openId} onClose={() => setOpenId(null)} onChanged={load} />}
      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}