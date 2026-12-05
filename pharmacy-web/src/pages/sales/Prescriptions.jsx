import { useEffect, useState } from 'react'
import { Eye, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'

const STATUS = {
  scanned: 'bg-amber-100 text-amber-800',
  failed: 'bg-red-100 text-red-700',
  verified: 'bg-green-100 text-green-700',
  discarded: 'bg-slate-200 text-slate-600',
}
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

function RxModal({ rx, onClose }) {
  const [url, setUrl] = useState(null)

  useEffect(() => {
    let u
    api.get(`/prescriptions/${rx.id}/image`, { responseType: 'blob' })
      .then((r) => { u = URL.createObjectURL(r.data); setUrl(u) })
      .catch(() => {})
    return () => { if (u) URL.revokeObjectURL(u) }
  }, [rx.id])

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-bold text-lg">{rx.rx_no}</h3>
          <button onClick={onClose}><X /></button>
        </div>
        <div className="grid md:grid-cols-2 gap-4 p-4 text-sm">
          <div className="border rounded-xl bg-slate-100 min-h-[200px] overflow-auto max-h-[70vh]">
            {url ? <img src={url} alt="prescription" className="w-full" /> : <div className="p-10 text-center text-slate-400">Loading...</div>}
          </div>
          <div className="space-y-2">
            <div>Status: <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS[rx.status]}`}>{rx.status}</span></div>
            <div>Patient: <b>{rx.patient_name || '-'}</b></div>
            <div>Doctor: <b>{rx.doctor_name || '-'}</b></div>
            <div>Uploaded: {rx.uploader?.name || '-'} · {fmt(rx.created_at)}</div>
            <div>Verified by: <b>{rx.verifier?.name || '-'}</b> {rx.verified_at && `· ${fmt(rx.verified_at)}`}</div>
            <div>Sale: <b className="text-blue-700">{rx.sale?.invoice_no || '-'}</b></div>
            {rx.ai_error && <div className="text-red-600">AI error: {rx.ai_error}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Prescriptions() {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/prescriptions', { params: { status: status || undefined, page } })
      .then((r) => {
        setRows(r.data.data)
        setMeta({ current_page: r.data.current_page, last_page: r.data.last_page })
        setErr('')
      })
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  }, [status, page])

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Prescriptions</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}
                className="border rounded-xl px-3 py-2 text-sm">
          <option value="">All status</option>
          <option value="open">Pending (verify කරන්න)</option>
          <option value="verified">Verified</option>
          <option value="failed">AI failed</option>
          <option value="discarded">Discarded</option>
        </select>
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['RX No', 'Date', 'Uploaded by', 'Patient', 'Status', 'Verified by', 'Sale', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">No prescriptions.</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{p.rx_no}</td>
                <td className="p-3">{fmt(p.created_at)}</td>
                <td className="p-3">{p.uploader?.name || '-'}</td>
                <td className="p-3">{p.patient_name || '-'}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS[p.status]}`}>{p.status}</span>
                </td>
                <td className="p-3">{p.verifier?.name || '-'}</td>
                <td className="p-3">{p.sale?.invoice_no || '-'}</td>
                <td className="p-3 text-right">
                  <button onClick={() => setView(p)} className="text-blue-600"><Eye size={16} /></button>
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

      {view && <RxModal rx={view} onClose={() => setView(null)} />}
    </div>
  )
}