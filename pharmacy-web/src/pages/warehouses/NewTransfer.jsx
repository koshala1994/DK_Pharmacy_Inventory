import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2, Search, Check } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)

// Stock තියෙන හැම batch එකක්ම, product එක අනුව group කරලා
function BatchPicker({ onPick, picked }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!open) return
    setLoading(true)
    const t = setTimeout(() => {
      api.get('/tgn/available-batches', { params: { q } })
        .then((r) => { setRes(r.data); setErr('') })
        .catch((ex) => setErr(`Items load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`))
        .finally(() => setLoading(false))
    }, 150)
    return () => clearTimeout(t)
  }, [q, open])

  const groups = []
  const index = {}
  res.forEach((b) => {
    const k = b.product.id
    if (index[k] === undefined) { index[k] = groups.length; groups.push({ product: b.product, batches: [] }) }
    groups[index[k]].batches.push(b)
  })

  return (
    <div className="relative">
      <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white">
        <Search size={18} className="text-slate-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
          placeholder="Click කරලා හැම stock එකම බලන්න, නැත්නම් product එකක් type කරන්න..." className="w-full outline-none" />
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-[28rem] overflow-y-auto">
          {err && <div className="px-4 py-3 text-sm text-red-600">{err}</div>}
          {!err && (
            <div className="sticky top-0 bg-slate-50 border-b px-4 py-2 text-xs text-slate-500">
              {loading ? 'Loading...' : `${groups.length} products · ${res.length} batches`}
              {res.length >= 500 && ' · තව බලන්න product එක type කරන්න'}
            </div>
          )}
          {!err && !loading && res.length === 0 && (
            <div className="px-4 py-3 text-sm text-slate-400">ඔබේ location එකේ stock එකක් නැහැ.</div>
          )}

          {groups.map((g) => (
            <div key={g.product.id} className="border-b last:border-b-0">
              <div className="px-4 pt-2 pb-1 flex items-center gap-2">
                <div className="font-semibold">{g.product.name} {g.product.strength}</div>
                <div className="text-xs text-slate-500">{g.product.dosage_form} · {g.product.code}</div>
                <div className="ml-auto text-xs text-slate-500">
                  Total {g.batches.reduce((a, b) => a + b.qty_on_hand, 0)}
                </div>
              </div>
              {g.batches.map((b) => {
                const added = picked.has(b.id)
                return (
                  <button type="button" key={b.id} disabled={added}
                    onMouseDown={(e) => { e.preventDefault(); onPick(b) }}
                    className="w-full text-left pl-8 pr-4 py-1.5 text-sm hover:bg-blue-50 disabled:bg-green-50 flex items-center gap-3">
                    <span className="text-slate-600">Batch {b.batch_no} · Exp {b.expiry_date}</span>
                    <span className="ml-auto text-slate-500">Stock {b.qty_on_hand}</span>
                    <span className="w-24 text-right font-medium">{money(b.selling_price)}</span>
                    {added && <Check size={14} className="text-green-600" />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function NewTransfer() {
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const branchId = useBranch((s) => s.branchId)
  const here = user.branches.find((b) => b.id === branchId)
  const isWarehouse = here?.type === 'warehouse'

  const [dests, setDests] = useState([])
  const [to, setTo] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState([])
  const [busy, setBusy] = useState(false)
  const [errs, setErrs] = useState([])

  useEffect(() => {
    if (!isWarehouse) return
    api.get('/tgn/destinations')
      .then((r) => setDests(r.data))
      .catch((ex) => setErrs([`Locations load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`]))
  }, [isWarehouse, branchId])

  const picked = new Set(lines.map((l) => l.batch.id))

  function addBatch(b) {
    setLines((ls) => (ls.some((l) => l.batch.id === b.id) ? ls : [...ls, { batch: b, qty: 1 }]))
  }
  const setQty = (id, qty) =>
    setLines((ls) => ls.map((l) => (l.batch.id === id
      ? { ...l, qty: Math.min(Math.max(1, Number(qty) || 1), l.batch.qty_on_hand) } : l)))
  const remove = (id) => setLines((ls) => ls.filter((l) => l.batch.id !== id))

  async function submit(e) {
    e.preventDefault()
    setErrs([])
    if (!to) return setErrs(['Destination location එක තෝරන්න.'])
    if (!lines.length) return setErrs(['අඩුම තරමින් item එකක් එකතු කරන්න.'])

    setBusy(true)
    try {
      await api.post('/tgn', {
        to_branch_id: Number(to),
        notes: notes || null,
        items: lines.map((l) => ({ batch_id: l.batch.id, qty: l.qty })),
      })
      navigate('/warehouses/tgn')
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErrs(e2 ? Object.values(e2).flat() : [ex.response?.data?.message || 'Something went wrong.'])
    } finally {
      setBusy(false)
    }
  }

  if (!isWarehouse) {
    return (
      <div className="p-6">
        <div className="bg-amber-50 text-amber-800 rounded-xl p-4 max-w-xl">
          TGN issue කරන්න පුළුවන් <b>Warehouse</b> එකකින් විතරයි. Top bar එකේ ඉහළ-වම Branch selector එකෙන් Warehouse එකට මාරු වෙන්න.
          Showrooms අතර stock මාරු කරන්න <b>Inventory → Item Transfers</b> පාවිච්චි කරන්න.
        </div>
      </div>
    )
  }

  const showrooms = dests.filter((d) => d.type === 'branch')
  const warehouses = dests.filter((d) => d.type === 'warehouse')

  return (
    <form onSubmit={submit} className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">New TGN</h1>
        <p className="text-sm text-slate-500">
          From: <b>{here.name}</b>. Issue කළාම මේ warehouse එකේ stock අඩු වෙනවා; ලබන location එක Accept කළාම එහි stock එකතු වෙනවා.
        </p>
      </div>

      {errs.length > 0 && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 space-y-1">
          {errs.map((m, i) => <div key={i}>{m}</div>)}
        </div>
      )}

      <div className="bg-white rounded-2xl border p-4 grid md:grid-cols-2 gap-3 text-sm">
        <label>To (location) * <span className="text-xs text-slate-400">({dests.length} locations)</span>
          <select className="w-full border rounded-lg p-2 mt-1" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">-</option>
            {showrooms.length > 0 && (
              <optgroup label="Showrooms">
                {showrooms.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
              </optgroup>
            )}
            {warehouses.length > 0 && (
              <optgroup label="Warehouses">
                {warehouses.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
              </optgroup>
            )}
          </select>
          {dests.length === 0 && !errs.length && (
            <span className="text-xs text-slate-400">වෙන locations නැහැ. Warehouses → Locations එකෙන් හදන්න.</span>
          )}
        </label>
        <label>Notes
          <input className="w-full border rounded-lg p-2 mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>

      <BatchPicker onPick={addBatch} picked={picked} />

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['#', 'Product', 'Batch', 'Expiry', 'Selling', 'In stock', 'Transfer qty', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {lines.length === 0 && (
              <tr><td colSpan={8} className="p-10 text-center text-slate-400">උඩින් search කරලා items එකතු කරන්න.</td></tr>
            )}
            {lines.map((l, i) => (
              <tr key={l.batch.id} className="border-t">
                <td className="p-3">{i + 1}</td>
                <td className="p-3">
                  <div className="font-medium">{l.batch.product.name} {l.batch.product.strength}</div>
                  <div className="text-xs text-slate-500">{l.batch.product.code} · {l.batch.product.dosage_form}</div>
                </td>
                <td className="p-3">{l.batch.batch_no}</td>
                <td className="p-3">{l.batch.expiry_date}</td>
                <td className="p-3">{money(l.batch.selling_price)}</td>
                <td className="p-3">{l.batch.qty_on_hand}</td>
                <td className="p-3">
                  <input type="number" min="1" max={l.batch.qty_on_hand} value={l.qty}
                    onChange={(e) => setQty(l.batch.id, e.target.value)} className="w-24 border rounded-lg p-2" />
                </td>
                <td className="p-3">
                  <button type="button" onClick={() => remove(l.batch.id)} className="text-red-500"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end">
        <button disabled={busy}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-6 py-2.5 font-semibold">
          {busy ? 'Issuing...' : 'Issue TGN'}
        </button>
      </div>
    </form>
  )
}