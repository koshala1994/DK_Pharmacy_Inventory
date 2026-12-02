import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, X, Eye, Printer, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'
import DocPrint from '../../components/DocPrint'
import { transferDoc } from '../../lib/printDocs'

const STATUS = {
  pending: 'bg-amber-100 text-amber-800',
  accepted: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-200 text-slate-600',
}
const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

export default function ItemTransfers() {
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
  const [printDoc, setPrintDoc] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const load = () =>
    api.get('/item-transfers', { params: { direction: dir === 'all' ? undefined : dir, status: status || undefined, page } })
      .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }) })

  const loadPending = () =>
    api.get('/item-transfers', { params: { direction: 'incoming', status: 'pending' } })
      .then((r) => setPendingIn(r.data.total)).catch(() => {})

  useEffect(() => { load() }, [dir, status, page])
  useEffect(() => { loadPending() }, [])

  const open = (id) => { setMsg(''); api.get(`/item-transfers/${id}`).then((r) => setDetail(r.data)) }

  async function act(kind, payload = {}) {
    setBusy(true); setMsg('')
    try {
      await api.post(`/item-transfers/${detail.id}/${kind}`, payload)
      const { data } = await api.get(`/item-transfers/${detail.id}`)
      setDetail(data)
      load(); loadPending()
    } catch (ex) {
      setMsg(ex.response?.data?.message || 'Error')
    } finally {
      setBusy(false)
    }
  }

  function accept() {
    if (!confirm('බඩු ඔක්කොම ලැබුණාද? Accept කළාම ඒවා ඔබේ location එකේ stock එකට එකතු වෙනවා.')) return
    act('accept')
  }
  function reject() {
    const reason = prompt('Reject කරන්න හේතුව?')
    if (!reason) return
    act('reject', { reason })
  }
  function cancel() {
    if (!confirm('මේ item transfer එක cancel කරන්නද? Stock එක ඔබේ location එකට ආපහු එකතු වෙනවා.')) return
    act('cancel')
  }

  const tab = (v, l) => (
    <button onClick={() => { setDir(v); setPage(1) }}
      className={`px-4 py-2 rounded-lg text-sm font-medium ${dir === v ? 'bg-blue-600 text-white' : 'bg-white border text-slate-600'}`}>
      {l}
    </button>
  )

  const atReceiver = detail && Number(detail.to_branch_id) === branchId
  const atSender = detail && Number(detail.from_branch_id) === branchId

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Item Transfers</h1>
          <p className="text-sm text-slate-500">
            Showrooms අතර stock මාරු කිරීම (Warehouse GRN stock එන තුරු බලන් නොඉඳ). Location: <b>{here?.name}</b>
          </p>
        </div>
        {can('inventory.itemtransfer.create') && here?.type === 'branch' && (
          <Link to="/item-transfers/new"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Item Transfer
          </Link>
        )}
      </div>

      {pendingIn > 0 && (
        <div className="bg-amber-50 text-amber-800 rounded-xl px-4 py-3 text-sm">
          මේ location එකට Accept කරන්න <b>{pendingIn}</b> item transfer එකක් තියෙනවා.
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        {tab('incoming', 'Incoming')}
        {tab('outgoing', 'Outgoing')}
        {tab('all', 'All')}
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}
                className="border rounded-xl px-3 py-2 text-sm ml-auto">
          <option value="">All status</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['No', 'Date', 'From', 'To', 'Items', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-slate-400">No item transfers.</td></tr>}
            {rows.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{t.tgn_no}</td>
                <td className="p-3">{fmt(t.created_at)}</td>
                <td className="p-3">{t.from_branch?.name}</td>
                <td className="p-3">{t.to_branch?.name}</td>
                <td className="p-3">{t.items_count}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS[t.status]}`}>{t.status}</span>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => open(t.id)} className="text-blue-600"><Eye size={16} /></button>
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
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">
                {detail.tgn_no}{' '}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS[detail.status]}`}>{detail.status}</span>
              </h3>
              <div className="flex items-center gap-3">
                <button onClick={() => setPrintDoc(transferDoc(detail))}
                  className="flex items-center gap-2 border rounded-lg px-3 py-1.5 text-blue-700 text-sm font-medium">
                  <Printer size={16} /> Print
                </button>
                <button onClick={() => setDetail(null)}><X /></button>
              </div>
            </div>

            <div className="p-4 text-sm space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-xl p-3">
                  <div>From: <b>{detail.from_branch?.name}</b></div>
                  <div>To: <b>{detail.to_branch?.name}</b></div>
                  <div>Issued: {fmt(detail.created_at)}</div>
                </div>
                <div className="border rounded-xl p-3">
                  {detail.notes && <div>Notes: {detail.notes}</div>}
                  {detail.resolved_at && <div>Resolved: {fmt(detail.resolved_at)}</div>}
                  {detail.reject_reason && <div className="text-red-600">Reject reason: {detail.reject_reason}</div>}
                  {!detail.notes && !detail.resolved_at && <div className="text-slate-400">-</div>}
                </div>
              </div>

              <table className="w-full">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>{['Product', 'Batch', 'Expiry', 'Qty', 'Selling'].map((h) => (
                    <th key={h} className="text-left p-2 font-semibold">{h}</th>))}</tr>
                </thead>
                <tbody>
                  {detail.items.map((i) => (
                    <tr key={i.id} className="border-t">
                      <td className="p-2">{i.product.name} {i.product.strength}</td>
                      <td className="p-2">{i.batch_no}</td>
                      <td className="p-2">{i.expiry_date}</td>
                      <td className="p-2 font-semibold">{i.qty}</td>
                      <td className="p-2">{money(i.selling_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {msg && <div className="text-red-600">{msg}</div>}

              {detail.status === 'pending' && (
                <div className="flex gap-2 justify-end flex-wrap pt-2">
                  {atReceiver && can('inventory.itemtransfer.accept') && (
                    <>
                      <button disabled={busy} onClick={reject}
                        className="border border-red-300 text-red-600 rounded-xl px-5 py-2 font-semibold">Reject</button>
                      <button disabled={busy} onClick={accept}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-2 font-semibold">
                        Accept & add to stock
                      </button>
                    </>
                  )}
                  {atSender && can('inventory.itemtransfer.cancel') && (
                    <button disabled={busy} onClick={cancel}
                      className="border rounded-xl px-5 py-2 font-semibold">Cancel transfer</button>
                  )}
                  {!atReceiver && !atSender && (
                    <div className="text-slate-500">Accept කරන්න {detail.to_branch?.name} location එකට මාරු වෙන්න.</div>
                  )}
                  {!atReceiver && atSender && (
                    <div className="text-slate-500 mr-auto">
                      {detail.to_branch?.name} එකේ කෙනෙක් Accept කරනකම් බලා සිටිනවා.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {printDoc && <DocPrint doc={printDoc} onClose={() => setPrintDoc(null)} />}
    </div>
  )
}