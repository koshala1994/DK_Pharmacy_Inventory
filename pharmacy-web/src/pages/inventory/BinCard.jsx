import { useEffect, useState } from 'react'
import { Search, Download } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

const fmt = (d) => (d ? new Date(d).toLocaleString() : '')

function ProductPicker({ onPick }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      api.get('/inventory/bin-card/products', { params: { q } }).then((r) => setRes(r.data)).catch(() => setRes([]))
    }, 200)
    return () => clearTimeout(t)
  }, [q, open])

  return (
    <div className="relative">
      <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white">
        <Search size={18} className="text-slate-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search product for bin card..." className="w-full outline-none" />
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-64 overflow-y-auto">
          {res.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">මේ location එකේ product එකක් නැහැ.</div>}
          {res.map((p) => (
            <button type="button" key={p.id}
              onMouseDown={(e) => { e.preventDefault(); onPick(p); setQ(''); setOpen(false) }}
              className="w-full text-left px-4 py-2 hover:bg-blue-50 border-b last:border-b-0">
              <div className="font-medium">{p.name} {p.strength}</div>
              <div className="text-xs text-slate-500">{p.code} · {p.dosage_form}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function BinCard() {
  const user = useAuth((s) => s.user)
  const branchId = useBranch((s) => s.branchId)
  const here = user.branches.find((b) => b.id === branchId)

  const [product, setProduct] = useState(null)
  const [batchId, setBatchId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!product) return
    setLoading(true)
    api.get('/inventory/bin-card', {
      params: { product_id: product.id, batch_id: batchId || undefined, from: from || undefined, to: to || undefined },
    })
      .then((r) => { setData(r.data); setErr('') })
      .catch((ex) => setErr(ex.response?.data?.message || 'Bin card load වුණේ නැහැ.'))
      .finally(() => setLoading(false))
  }, [product, batchId, from, to])

  function pick(p) { setProduct(p); setBatchId(''); setData(null) }

  function exportCsv() {
    const head = ['Date', 'Document', 'No', 'Party', 'Batch', 'Expiry', 'In', 'Out', 'Balance', 'User']
    const lines = [
      head,
      ['', 'Opening balance', '', '', '', '', '', '', data.opening, ''],
      ...data.rows.map((r) => [fmt(r.created_at), r.label, r.document_no || '', r.party || '',
        r.batch_no, r.expiry_date, r.in ?? '', r.out ?? '', r.balance, r.user || '']),
      ['', 'Closing balance', '', '', '', '', data.total_in, data.total_out, data.closing, ''],
    ]
    const csv = lines.map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `bin-card-${product.code}.csv`
    a.click()
  }

  const typeColor = (t) =>
    t === 'sale' || t === 'transfer_out' ? 'text-red-600' : 'text-green-700'

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Bin Card</h1>
        <p className="text-sm text-slate-500">Location: <b>{here?.name}</b>. Product එකක හැම stock චලනයක්ම.</p>
      </div>

      <div className="bg-white rounded-2xl border p-4 space-y-3">
        <ProductPicker onPick={pick} />

        {product && (
          <div className="flex gap-3 flex-wrap items-end text-sm">
            <div className="mr-auto">
              <div className="font-semibold text-base">{product.name} {product.strength}</div>
              <div className="text-xs text-slate-500">{product.code} · {product.dosage_form}</div>
            </div>
            <label>Batch
              <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="block border rounded-lg p-2 mt-1">
                <option value="">All batches</option>
                {(data?.batches || []).map((b) => (
                  <option key={b.id} value={b.id}>{b.batch_no} · exp {b.expiry_date} · {b.qty_on_hand}</option>
                ))}
              </select>
            </label>
            <label>From
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="block border rounded-lg p-2 mt-1" />
            </label>
            <label>To
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="block border rounded-lg p-2 mt-1" />
            </label>
            {data && (
              <button onClick={exportCsv}
                className="flex items-center gap-2 border rounded-lg px-3 py-2 text-blue-600">
                <Download size={16} /> CSV
              </button>
            )}
          </div>
        )}
      </div>

      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}
      {!product && <div className="text-slate-500">උඩින් product එකක් තෝරන්න.</div>}
      {loading && <div className="text-slate-500">Loading...</div>}

      {data && (
        <>
          {!data.reconciled && (
            <div className="bg-amber-50 text-amber-800 text-sm rounded-xl p-3">
              සැලකිය යුතුයි: ledger එකේ මුළු balance එක <b>{data.ledger_total}</b> ඒත් batches වල තියෙන stock <b>{data.on_hand}</b>.
              මේ දෙක ගැලපෙන්නේ නැහැ (stock adjust කළා වගේ ledger එකේ සටහන් නැති වෙනසක් තියෙන්න ඇති).
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="bg-white border rounded-xl p-3"><div className="text-slate-500">Opening</div><div className="text-xl font-bold">{data.opening}</div></div>
            <div className="bg-white border rounded-xl p-3"><div className="text-slate-500">Total in</div><div className="text-xl font-bold text-green-700">{data.total_in}</div></div>
            <div className="bg-white border rounded-xl p-3"><div className="text-slate-500">Total out</div><div className="text-xl font-bold text-red-600">{data.total_out}</div></div>
            <div className="bg-blue-700 text-white rounded-xl p-3"><div className="opacity-80">Closing balance</div><div className="text-xl font-bold">{data.closing}</div></div>
          </div>

          <div className="bg-white rounded-2xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>{['Date', 'Document', 'No', 'Party', 'Batch', 'Expiry', 'In', 'Out', 'Balance', 'User'].map((h) => (
                  <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
              </thead>
              <tbody>
                <tr className="border-t bg-slate-50">
                  <td className="p-3" colSpan={8}>Opening balance</td>
                  <td className="p-3 font-semibold">{data.opening}</td>
                  <td />
                </tr>
                {data.rows.length === 0 && (
                  <tr><td colSpan={10} className="p-8 text-center text-slate-400">මේ කාලයේ චලනයක් නැහැ.</td></tr>
                )}
                {data.rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-3 whitespace-nowrap">{fmt(r.created_at)}</td>
                    <td className={`p-3 font-medium ${typeColor(r.type)}`}>{r.label}</td>
                    <td className="p-3 text-blue-700">{r.document_no || '-'}</td>
                    <td className="p-3">{r.party || '-'}</td>
                    <td className="p-3">{r.batch_no}</td>
                    <td className="p-3">{r.expiry_date}</td>
                    <td className="p-3 text-green-700 font-medium">{r.in ?? ''}</td>
                    <td className="p-3 text-red-600 font-medium">{r.out ?? ''}</td>
                    <td className="p-3 font-semibold">{r.balance}</td>
                    <td className="p-3">{r.user || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}