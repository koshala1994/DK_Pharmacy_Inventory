import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

const today = () => new Date().toLocaleDateString('en-CA')
const tomorrow = () => {
  const d = new Date(); d.setDate(d.getDate() + 1)
  return d.toLocaleDateString('en-CA')
}
const addDays = (d, n) => {
  const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + Number(n || 0))
  return x.toLocaleDateString('en-CA')
}
const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const newRow = () => ({
  key: Math.random().toString(36).slice(2),
  product: null, batch_no: '', expiry_date: '', qty: '', cost_price: '', selling_price: '',
})

// Product නම type කරද්දී suggestions: ↑ ↓ Enter වලින් තෝරන්න පුළුවන්
function ProductPicker({ value, onPick }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (!open || !q.trim()) { setResults([]); return }
    setLoading(true)
    const t = setTimeout(() => {
      api.get('/products', { params: { search: q, per_page: 8, status: 'active' } })
        .then((r) => { setResults(r.data.data); setActive(0) })
        .finally(() => setLoading(false))
    }, 200)
    return () => clearTimeout(t)
  }, [q, open])

  const choose = (p) => { onPick(p); setQ(''); setOpen(false) }

  function onKey(e) {
    if (e.key === 'Enter') e.preventDefault()          // form submit වෙන්න දෙන්න එපා
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') choose(results[active])
    else if (e.key === 'Escape') setOpen(false)
  }

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-medium">{value.name} {value.strength}</div>
          <div className="text-xs text-slate-500">{value.code} · {value.dosage_form}</div>
        </div>
        <button type="button" className="text-xs text-blue-600" onClick={() => onPick(null)}>change</button>
      </div>
    )
  }

  return (
    <div className="relative">
      <input value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKey}
        placeholder="Type product name..." className="w-full border rounded-lg p-2" />
      {open && q.trim() && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-64 overflow-y-auto">
          {loading && results.length === 0 && <div className="px-3 py-2 text-sm text-slate-400">Searching...</div>}
          {!loading && results.length === 0 && (
            <div className="px-3 py-2 text-sm text-slate-400">
              Product එකක් නැහැ. Products page එකෙන් අලුතින් හදන්න.
            </div>
          )}
          {results.map((p, i) => (
            <button type="button" key={p.id}
              onMouseDown={(e) => { e.preventDefault(); choose(p) }}
              onMouseEnter={() => setActive(i)}
              className={`w-full text-left px-3 py-2 ${i === active ? 'bg-blue-50' : ''}`}>
              <div className="font-medium">{p.name} {p.strength}</div>
              <div className="text-xs text-slate-500">{p.code} · {p.dosage_form}{p.generic_name ? ` · ${p.generic_name}` : ''}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function NewPurchase() {
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const branchId = useBranch((s) => s.branchId)
  const here = user.branches.find((b) => b.id === branchId)
  const canReceive = here?.type === 'warehouse'
  const [suppliers, setSuppliers] = useState([])
  const [head, setHead] = useState({
    supplier_id: '', invoice_no: '', purchase_date: today(), notes: '',
    payment_type: 'cash', credit_period_days: '',
  })
  const [rows, setRows] = useState([newRow()])
  const [busy, setBusy] = useState(false)
  const [errs, setErrs] = useState([])

  useEffect(() => { api.get('/suppliers').then((r) => setSuppliers(r.data.filter((s) => s.is_active))) }, [])

  const supplier = suppliers.find((s) => String(s.id) === String(head.supplier_id))

  // supplier තෝරද්දී ඔහුගේ payment terms ඉබේම එනවා (GRN එකේදී වෙනස් කරන්නත් පුළුවන්)
  function onSupplier(id) {
    const s = suppliers.find((x) => String(x.id) === String(id))
    setHead({...head, supplier_id: id, payment_type: s?.payment_type || 'cash', credit_period_days: s?.credit_period_days ?? '',})
  }

  const setRow = (key, patch) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const removeRow = (key) => setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs))
  const lineTotal = (r) => (Number(r.qty) || 0) * (Number(r.cost_price) || 0)
  const total = rows.reduce((a, r) => a + lineTotal(r), 0)
  const isCredit = head.payment_type === 'credit'
  const dueDate = isCredit && Number(head.credit_period_days) > 0
    ? addDays(head.purchase_date, head.credit_period_days) : null

  function pick(key, p) {
    if (!p) return setRow(key, { product: null })
    setRow(key, { product: p, cost_price: p.cost_price, selling_price: p.selling_price })
  }

  async function submit(e) {
    e.preventDefault()
    setErrs([])
    if (!canReceive) return setErrs(['Warehouse එකකට මාරු වෙලා GRN දාන්න.'])
    if (rows.some((r) => !r.product)) return setErrs(['හැම line එකකටම product එකක් තෝරන්න.'])
    if (isCredit && !head.supplier_id) return setErrs(['Credit purchase එකකට supplier කෙනෙක් තෝරන්න.'])
    if (isCredit && !(Number(head.credit_period_days) > 0)) return setErrs(['Credit period (days) දාන්න.'])

    const payload = {
      supplier_id: head.supplier_id || null,
      invoice_no: head.invoice_no || null,
      purchase_date: head.purchase_date,
      notes: head.notes || null,
      payment_type: head.payment_type,
      credit_period_days: isCredit ? Number(head.credit_period_days) : null,
      items: rows.map((r) => ({
        product_id: r.product.id,
        batch_no: r.batch_no,
        expiry_date: r.expiry_date,
        qty: Number(r.qty),
        cost_price: Number(r.cost_price),
        selling_price: Number(r.selling_price),
      })),
    }

    setBusy(true)
    try {
      await api.post('/purchases', payload)
      navigate('/purchases')
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErrs(e2 ? Object.values(e2).flat() : [ex.response?.data?.message || 'Something went wrong.'])
    } finally {
      setBusy(false)
    }
  }

  const cell = 'w-full border rounded-lg p-2'

  return (
    <form onSubmit={submit} className="p-6 space-y-4">
      <h1 className="text-2xl font-bold text-blue-950">New Purchase (GRN)</h1>
      {!canReceive && (
        <div className="bg-amber-50 text-amber-800 rounded-xl p-3 text-sm">
          <b>{here?.name}</b> කියන්නේ Branch location එකක්. Stock එකතු කරන්න පුළුවන් Warehouse එකකට විතරයි. Branch එකට stock එන්නේ Warehouse එකෙන් TGN එකක් Accept කළාම.
        </div>
      )}
      {errs.length > 0 && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 space-y-1">
          {errs.map((m, i) => <div key={i}>{m}</div>)}
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border p-4 grid md:grid-cols-4 gap-3 text-sm">
        <label>Supplier
          <select className={cell + ' mt-1'} value={head.supplier_id} onChange={(e) => onSupplier(e.target.value)}>
            <option value="">Opening stock / No supplier</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Supplier invoice no
          <input className={cell + ' mt-1'} value={head.invoice_no}
                 onChange={(e) => setHead({ ...head, invoice_no: e.target.value })} />
        </label>
        <label>Date *
          <input type="date" className={cell + ' mt-1'} value={head.purchase_date}
                 onChange={(e) => setHead({ ...head, purchase_date: e.target.value })} />
        </label>
        <label>Notes
          <input className={cell + ' mt-1'} value={head.notes}
                 onChange={(e) => setHead({ ...head, notes: e.target.value })} />
        </label>
      </div>

      {/* Payment + supplier info */}
      <div className="grid md:grid-cols-2 gap-4 text-sm">
        <div className="bg-white rounded-2xl border p-4 space-y-3">
          <div className="font-semibold text-slate-700">Payment</div>
          <div className="flex gap-4">
            {[['cash', 'Cash'], ['credit', 'Credit']].map(([v, l]) => (
              <label key={v} className="flex items-center gap-2">
                <input type="radio" name="ptype" checked={head.payment_type === v}
                       onChange={() => setHead({ ...head, payment_type: v })} /> {l}
              </label>
            ))}
          </div>
          {isCredit && (
            <div className="flex items-end gap-4 flex-wrap">
              <label>Credit period (days) *
                <input type="number" min="1" max="365" className={cell + ' mt-1 w-32'}
                       value={head.credit_period_days}
                       onChange={(e) => setHead({ ...head, credit_period_days: e.target.value })} />
              </label>
              <div className="pb-2">
                Due date: <b className="text-amber-700">{dueDate || '-'}</b>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border p-4">
          <div className="font-semibold text-slate-700 mb-2">Supplier bank details</div>
          {supplier?.account_no ? (
            <div className="space-y-0.5">
              <div className="font-medium">{supplier.bank_name} {supplier.bank_branch && `· ${supplier.bank_branch}`}</div>
              <div>{supplier.account_name}</div>
              <div className="text-slate-600">{supplier.account_no}</div>
            </div>
          ) : (
            <div className="text-slate-400">
              {supplier ? 'මේ supplier ට bank details දාලා නැහැ.' : 'Supplier කෙනෙක් තෝරන්න.'}
            </div>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {['#', 'Product', 'Batch no *', 'Expiry date *', 'Qty *', 'Cost *', 'Selling *', 'Line total', ''].map((h) => (
                <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const loss = Number(r.selling_price) > 0 && Number(r.selling_price) < Number(r.cost_price)
              return (
                <tr key={r.key} className="border-t align-top">
                  <td className="p-3">{i + 1}</td>
                  <td className="p-3 min-w-[240px]">
                    <ProductPicker value={r.product} onPick={(p) => pick(r.key, p)} />
                  </td>
                  <td className="p-3"><input className={cell + ' w-28'} value={r.batch_no}
                      onChange={(e) => setRow(r.key, { batch_no: e.target.value })} /></td>
                  <td className="p-3"><input type="date" min={tomorrow()} className={cell}
                      value={r.expiry_date} onChange={(e) => setRow(r.key, { expiry_date: e.target.value })} /></td>
                  <td className="p-3"><input type="number" min="1" className={cell + ' w-20'} value={r.qty}
                      onChange={(e) => setRow(r.key, { qty: e.target.value })} /></td>
                  <td className="p-3"><input type="number" step="0.01" min="0" className={cell + ' w-24'} value={r.cost_price}
                      onChange={(e) => setRow(r.key, { cost_price: e.target.value })} /></td>
                  <td className="p-3">
                    <input type="number" step="0.01" min="0"
                      className={`${cell} w-24 ${loss ? 'border-red-400 bg-red-50' : ''}`}
                      value={r.selling_price} onChange={(e) => setRow(r.key, { selling_price: e.target.value })} />
                    {loss && <div className="text-xs text-red-600">cost එකට වඩා අඩුයි</div>}
                  </td>
                  <td className="p-3 font-medium whitespace-nowrap">{money(lineTotal(r))}</td>
                  <td className="p-3">
                    <button type="button" onClick={() => removeRow(r.key)} className="text-red-500"><Trash2 size={16} /></button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="p-3 border-t">
          <button type="button" onClick={() => setRows([...rows, newRow()])}
            className="flex items-center gap-1 text-blue-600 text-sm font-semibold">
            <Plus size={16} /> Add line
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-500 max-w-xl">
          එකම product එකට batch no / expiry / cost / selling price වෙනස් නම් වෙනම line එකක් දාන්න.
          ඒවා stock එකේ වෙන වෙනම batches විදිහට තියෙනවා, POS එකේ වෙන වෙනම මිලට පෙනෙනවා.
        </div>
        <div className="text-right">
          <div className="text-sm text-slate-500">Total cost</div>
          <div className="text-2xl font-bold">{money(total)}</div>
          <div className="text-xs text-slate-500">{isCredit ? `Credit · due ${dueDate || '-'}` : 'Cash · paid'}</div>
          <button disabled={busy || !canReceive}
            className="mt-2 bg-[#0DBF70] hover:bg-[#08A65A] disabled:bg-slate-300 text-white rounded-xl px-6 py-2.5 font-semibold">
            {busy ? 'Saving...' : 'Save & Add to Stock'}
          </button>
        </div>
      </div>
    </form>
  )
}