import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, X, ChevronLeft, ChevronRight, Eye, Printer } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'
import DocPrint from '../../components/DocPrint'
import { grnDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const todayStr = () => new Date().toLocaleDateString('en-CA')

function PayBadge({ p }) {
  if (p.payment_status === 'paid') {
    return <span className="rounded-full px-2 py-0.5 text-xs bg-green-100 text-green-700 font-medium">Paid</span>
  }
  const overdue = p.due_date && p.due_date < todayStr()
  return (
    <div>
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        overdue ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
        {overdue ? 'Overdue' : 'Unpaid'}
      </span>
      {p.due_date && <div className="text-xs text-slate-500 mt-0.5">Due {p.due_date}</div>}
    </div>
  )
}

export default function Purchases() {
  const can = useAuth((s) => s.can)
  const user = useAuth((s) => s.user)
  const branchId = useBranch((s) => s.branchId)
  const here = user.branches.find((b) => b.id === branchId)

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState(null)
  const [printDoc, setPrintDoc] = useState(null)

  useEffect(() => {
    api.get('/purchases', { params: { page } }).then((r) => {
      setRows(r.data.data)
      setMeta({ current_page: r.data.current_page, last_page: r.data.last_page })
    })
  }, [page])

  const open = (id) => api.get(`/purchases/${id}`).then((r) => setDetail(r.data))

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Purchases</h1>
        {can('purchases.purchase.create') && (
          <Link to="/purchases/new"
            className="flex items-center gap-2 bg-[#0DBF70] hover:bg-[#08A65A] text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Purchase
          </Link>
        )}
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['GRN No', 'Date', 'Supplier', 'Invoice', 'Items', 'Total', 'Payment', 'Status', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold">{h}</th>))}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-slate-400">No purchases yet.</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-semibold text-blue-700">{p.grn_no}</td>
                <td className="p-3">{p.purchase_date}</td>
                <td className="p-3">{p.supplier?.name || 'Opening stock'}</td>
                <td className="p-3">{p.invoice_no || '-'}</td>
                <td className="p-3">{p.items_count}</td>
                <td className="p-3 font-medium">{money(p.total)}</td>
                <td className="p-3">
                  {p.payment_type === 'credit' ? `Credit · ${p.credit_period_days}d` : 'Cash'}
                </td>
                <td className="p-3"><PayBadge p={p} /></td>
                <td className="p-3 text-right">
                  <button onClick={() => open(p.id)} className="text-blue-600"><Eye size={16} /></button>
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
              <h3 className="font-bold text-lg">{detail.grn_no} · {detail.purchase_date}</h3>
              <div className="flex items-center gap-3">
                <button onClick={() => setPrintDoc(grnDoc(detail, here?.name))}
                  className="flex items-center gap-2 border rounded-lg px-3 py-1.5 text-blue-700 text-sm font-medium">
                  <Printer size={16} /> Print GRN
                </button>
                <button onClick={() => setDetail(null)}><X /></button>
              </div>
            </div>
            <div className="p-4 text-sm space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div className="border rounded-xl p-3">
                  <div>Supplier: <b>{detail.supplier?.name || 'Opening stock'}</b></div>
                  <div>Invoice: <b>{detail.invoice_no || '-'}</b></div>
                  <div>
                    Payment: <b>{detail.payment_type === 'credit' ? `Credit · ${detail.credit_period_days} days` : 'Cash'}</b>
                  </div>
                  {detail.due_date && <div>Due date: <b>{detail.due_date}</b></div>}
                  <div>Paid: <b>{money(detail.paid_amount)}</b> / {money(detail.total)}</div>
                </div>
                <div className="border rounded-xl p-3">
                  <div className="font-semibold mb-1">Supplier bank</div>
                  {detail.supplier?.account_no ? (
                    <>
                      <div>{detail.supplier.bank_name} {detail.supplier.bank_branch && `· ${detail.supplier.bank_branch}`}</div>
                      <div>{detail.supplier.account_name}</div>
                      <div className="text-slate-600">{detail.supplier.account_no}</div>
                    </>
                  ) : <div className="text-slate-400">-</div>}
                </div>
              </div>

              <table className="w-full">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>{['Product', 'Batch', 'Expiry', 'Qty', 'Cost', 'Selling', 'Total'].map((h) => (
                    <th key={h} className="text-left p-2 font-semibold">{h}</th>))}</tr>
                </thead>
                <tbody>
                  {detail.items.map((i) => (
                    <tr key={i.id} className="border-t">
                      <td className="p-2">{i.product.name} {i.product.strength}</td>
                      <td className="p-2">{i.batch_no}</td>
                      <td className="p-2">{i.expiry_date}</td>
                      <td className="p-2">{i.qty}</td>
                      <td className="p-2">{money(i.cost_price)}</td>
                      <td className="p-2">{money(i.selling_price)}</td>
                      <td className="p-2 font-medium">{money(i.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-right text-lg font-bold">Total: {money(detail.total)}</div>
            </div>
          </div>
        </div>
      )}

      {printDoc && <DocPrint doc={printDoc} onClose={() => setPrintDoc(null)} />}
    </div>
  )
}