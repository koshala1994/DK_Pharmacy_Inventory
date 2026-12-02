import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, X, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

const STATUS = {
  pending: 'bg-amber-100 text-amber-800',
  sent: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-200 text-slate-600',
  returned: 'bg-orange-100 text-orange-700',
}
const STATUS_TEXT = { sent: 'sent (Item transfer accept කරන්න)', returned: 'returned' }
const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

function Badge({ s }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS[s] || ''}`}>
      {STATUS_TEXT[s] || s}
    </span>
  )
}

// request කරපු qty එකට FEFO පිළිවෙළට auto allocate
function autoAlloc(items) {
  const a = {}
  items.forEach((it) => {
    let need = it.qty_requested
    ;(it.batches || []).forEach((b) => {
      const q = Math.min(need, b.qty_on_hand)
      if (q > 0) { a[b.id] = q; need -= q }
    })
  })
  return a
}

export default function Requests() {
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const can = useAuth((s) => s.can)
  const branchId = useBranch((s) => s.branchId)
  const here = user.branches.find((b) => b.id === branchId)

  const [dir, setDir] = useState('incoming')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [pendingIn, setPendingIn] = useState(0)
  const [detail, setDetail] = useState(null)
  const [alloc, setAlloc] = useState({})
  const [sendNote, setSendNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const load = () =>
    api.get('/stock-requests', { params: { direction: dir === 'all' ? undefined : dir, status: status || undefined, page } })
      .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }) })

  const loadPending = () =>
    api.get('/stock-requests', { params: { direction: 'incoming', status: 'pending' } })
      .then((r) => setPendingIn(r.data.total)).catch(() => {})

  useEffect(() => { load() }, [dir, status, page])
  useEffect(() => { loadPending() }, [])

  const openDetail = (id) => {
    setMsg(''); setSendNote('')
    api.get(`/stock-requests/${id}`).then((r) => {
      setDetail(r.data)
      setAlloc(autoAlloc(r.data.items))
    })
  }

  const isTarget = detail && Number(detail.to_branch_id) === branchId
  const isRequester = detail && Number(detail.from_branch_id) === branchId
  const canRespond = detail && detail.status === 'pending' && isTarget && can('inventory.request.handle')

  const sentFor = (it) => (it.batches || []).reduce((s, b) => s + (Number(alloc[b.id]) || 0), 0)

  function setAllocQty(it, b, val) {
    const others = sentFor(it) - (Number(alloc[b.id]) || 0)
    const max = Math.max(0, Math.min(b.qty_on_hand, it.qty_requested - others))
    const v = Math.min(Math.max(0, Number(val) || 0), max)
    setAlloc({ ...alloc, [b.id]: v })
  }

  async function act(kind, payload = {}) {
    setBusy(true); setMsg('')
    try {
      await api.post(`/stock-requests/${detail.id}/${kind}`, payload)
      const { data } = await api.get(`/stock-requests/${detail.id}`)
      setDetail(data); setAlloc({})
      load(); loadPending()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setMsg(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Error')
    } finally {
      setBusy(false)
    }
  }

  function send() {
    const items = Object.entries(alloc).filter(([, q]) => Number(q) > 0)
      .map(([id, q]) => ({ batch_id: Number(id), qty: Number(q) }))
    if (!items.length) return setMsg('අඩුම තරමින් එක batch එකකින් qty එකක් දාන්න (නැත්නම් Reject කරන්න).')
    if (!confirm('Accept කරලා TGN එකක් හදලා stock එක යවන්නද? ඔබේ stock එකෙන් qty අඩු වෙනවා.')) return
    act('fulfil', { items, notes: sendNote || null })
  }
  function reject() {
    const reason = prompt('Reject කරන්න හේතුව?')
    if (!reason) return
    act('reject', { reason })
  }
  function cancel() {
    if (!confirm('මේ request එක cancel කරන්නද?')) return
    act('cancel')
  }

  const tab = (v, l) => (
    <button onClick={() => { setDir(v); setPage(1) }}
      className={`px-4 py-2 rounded-lg text-sm font-medium ${dir === v ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600'}`}>
      {l}
    </button>
  )

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Stock Requests</h1>
          <p className="text-sm text-slate-500">Location: <b>{here?.name}</b></p>
        </div>
        {can('inventory.request.create') && (
          <Link to="/requests/new"
            className="flex items-center gap-2 bg-[#0DBF70] hover:bg-[#08A65A] text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Request
          </Link>
        )}
      </div>

      {pendingIn > 0 && (
        <div className="bg-amber-50 text-amber-800 rounded-xl px-4 py-3 text-sm">
          මේ location එකට respond කරන්න <b>{pendingIn}</b> stock request තියෙනවා.
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        {tab('incoming', 'Incoming (අපෙන් ඉල්ලපු)')}
        {tab('outgoing', 'Outgoing (අපි ඉල්ලපු)')}
        {tab('all', 'All')}
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}
                className="border rounded-xl px-3 py-2 text-sm ml-auto">
          <option value="">All status</option>
          <option value="pending">Pending</option>
          <option value="sent">Sent</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Request No', 'Date', 'From', 'To', 'Items', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-slate-400">No requests.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{r.request_no}</td>
                <td className="p-3">{fmt(r.created_at)}</td>
                <td className="p-3">{r.from_branch?.name}</td>
                <td className="p-3">{r.to_branch?.name}</td>
                <td className="p-3">{r.items_count}</td>
                <td className="p-3"><Badge s={r.display_status} /></td>
                <td className="p-3 text-right">
                  <button onClick={() => openDetail(r.id)} className="text-blue-600"><Eye size={16} /></button>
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

      {detail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
              <h3 className="font-bold text-lg">
                {detail.request_no} <span className="ml-2"><Badge s={detail.display_status} /></span>
              </h3>
              <button onClick={() => setDetail(null)}><X /></button>
            </div>

            <div className="p-4 text-sm space-y-4">
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-xl p-3">
                  <div>From (request කළේ): <b>{detail.from_branch?.name}</b></div>
                  <div>To (stock තියෙන): <b>{detail.to_branch?.name}</b></div>
                  <div>Requested: {fmt(detail.created_at)}</div>
                </div>
                <div className="border rounded-xl p-3">
                  {detail.notes && <div>Notes: {detail.notes}</div>}
                  {detail.reject_reason && <div className="text-red-600">Reject reason: {detail.reject_reason}</div>}
                  {detail.transfer_note && (
                    <div>TGN: <b>{detail.transfer_note.tgn_no}</b> ({detail.transfer_note.status})</div>
                  )}
                  {!detail.notes && !detail.reject_reason && !detail.transfer_note && <div className="text-slate-400">-</div>}
                </div>
              </div>

              {/* Items */}
              {!canRespond && (
                <table className="w-full">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>{['Item', 'Requested', 'Sent'].map((h) => <th key={h} className="text-left p-2 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {detail.items.map((it) => (
                      <tr key={it.id} className="border-t">
                        <td className="p-2">{it.product.name} {it.product.strength}</td>
                        <td className="p-2">{it.qty_requested}</td>
                        <td className="p-2">{detail.status === 'sent' ? it.qty_sent : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* Respond: batches allocate කරන්න */}
              {canRespond && (
                <div className="space-y-4">
                  <div className="flex items-center">
                    <div className="font-semibold text-slate-700">ඔබේ stock එකෙන් යවන්න (batch-wise)</div>
                    <button type="button" onClick={() => setAlloc(autoAlloc(detail.items))}
                            className="ml-auto text-blue-600 text-xs">Auto allocate (FEFO)</button>
                  </div>

                  {detail.items.map((it) => {
                    const sent = sentFor(it)
                    return (
                      <div key={it.id} className="border rounded-xl p-3">
                        <div className="flex items-center">
                          <div className="font-medium">{it.product.name} {it.product.strength}</div>
                          <div className={`ml-auto text-xs ${sent < it.qty_requested ? 'text-amber-700' : 'text-green-700'}`}>
                            Sending {sent} of {it.qty_requested}
                          </div>
                        </div>
                        {(it.batches || []).length === 0 ? (
                          <div className="text-xs text-red-600 mt-2">ඔබේ location එකේ මේ item එකේ stock එකක් නැහැ.</div>
                        ) : (
                          <table className="w-full mt-2 text-xs">
                            <thead className="text-slate-500">
                              <tr>{['Batch', 'Expiry', 'Price', 'In stock', 'Send qty'].map((h) => (
                                <th key={h} className="text-left py-1 font-medium">{h}</th>))}</tr>
                            </thead>
                            <tbody>
                              {it.batches.map((b) => (
                                <tr key={b.id} className="border-t">
                                  <td className="py-1.5">{b.batch_no}</td>
                                  <td>{b.expiry_date}</td>
                                  <td>{money(b.selling_price)}</td>
                                  <td>{b.qty_on_hand}</td>
                                  <td>
                                    <input type="number" min="0" max={b.qty_on_hand} value={alloc[b.id] ?? 0}
                                      onChange={(e) => setAllocQty(it, b, e.target.value)}
                                      className="w-20 border rounded-lg p-1" />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )
                  })}

                  <label className="block">Notes (TGN එකට)
                    <input className="w-full border rounded-lg p-2 mt-1" value={sendNote} onChange={(e) => setSendNote(e.target.value)} />
                  </label>
                </div>
              )}

              {msg && <div className="text-red-600">{msg}</div>}

              <div className="flex gap-2 justify-end flex-wrap">
                {canRespond && (
                  <>
                    <button disabled={busy} onClick={reject}
                      className="border border-red-300 text-red-600 rounded-xl px-5 py-2 font-semibold">Reject</button>
                    <button disabled={busy} onClick={send}
                      className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-2 font-semibold">
                      Accept & Send
                    </button>
                  </>
                )}
                {detail.status === 'pending' && isRequester && can('inventory.request.cancel') && (
                  <button disabled={busy} onClick={cancel} className="border rounded-xl px-5 py-2 font-semibold">Cancel request</button>
                )}
                {detail.display_status === 'sent' && isRequester && (
                  <button onClick={() => navigate('/item-transfers')}
                    className="bg-blue-600 text-white rounded-xl px-5 py-2 font-semibold">
                    Item transfer එක Accept කරන්න
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}