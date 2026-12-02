import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import { useBranch } from '../../store/branch'

function ProductSearch({ onPick }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open || !q.trim()) { setRes([]); return }
    const t = setTimeout(() => {
      api.get('/stock-requests/products', { params: { q } }).then((r) => setRes(r.data)).catch(() => setRes([]))
    }, 200)
    return () => clearTimeout(t)
  }, [q, open])

  return (
    <div className="relative">
      <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white">
        <Search size={18} className="text-slate-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
          placeholder="Search item to request (e.g. wheelchair)..." className="w-full outline-none" />
      </div>
      {open && q.trim() && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-64 overflow-y-auto">
          {res.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">Product එකක් නැහැ.</div>}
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

export default function NewRequest() {
  const navigate = useNavigate()
  const user = useAuth((s) => s.user)
  const branchId = useBranch((s) => s.branchId)
  const here = user.branches.find((b) => b.id === branchId)

  const [locations, setLocations] = useState([])
  const [to, setTo] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState([]) // {product, qty, avail}
  const [busy, setBusy] = useState(false)
  const [errs, setErrs] = useState([])

  useEffect(() => { api.get('/stock-requests/locations').then((r) => setLocations(r.data)).catch(() => {}) }, [])

  async function addProduct(p) {
    if (lines.some((l) => l.product.id === p.id)) return
    setLines((ls) => [...ls, { product: p, qty: 1, avail: null }])
    try {
      const { data } = await api.get('/stock-requests/availability', { params: { product_id: p.id } })
      setLines((ls) => ls.map((l) => (l.product.id === p.id ? { ...l, avail: data } : l)))
    } catch {
      setLines((ls) => ls.map((l) => (l.product.id === p.id ? { ...l, avail: [] } : l)))
    }
  }
  const setQty = (id, qty) =>
    setLines((ls) => ls.map((l) => (l.product.id === id ? { ...l, qty: Math.max(1, Number(qty) || 1) } : l)))
  const remove = (id) => setLines((ls) => ls.filter((l) => l.product.id !== id))

  async function submit(e) {
    e.preventDefault()
    setErrs([])
    if (!to) return setErrs(['Request කරන location එක (Request from) තෝරන්න.'])
    if (!lines.length) return setErrs(['අඩුම තරමින් item එකක් එකතු කරන්න.'])

    setBusy(true)
    try {
      await api.post('/stock-requests', {
        to_branch_id: Number(to),
        notes: notes || null,
        items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty })),
      })
      navigate('/requests')
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErrs(e2 ? Object.values(e2).flat() : [ex.response?.data?.message || 'Something went wrong.'])
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">New Stock Request</h1>
        <p className="text-sm text-slate-500">
          From: <b>{here?.name}</b>. Request එක ලැබෙන location එකට notification එකක් යනවා. ඒ අය Accept කරලා stock එක TGN එකකින් එවනවා.
        </p>
      </div>

      {errs.length > 0 && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 space-y-1">
          {errs.map((m, i) => <div key={i}>{m}</div>)}
        </div>
      )}

      <div className="bg-white rounded-2xl border p-4 grid md:grid-cols-2 gap-3 text-sm">
        <label>Request from (location) *
          <select className="w-full border rounded-lg p-2 mt-1" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">-</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}{l.type === 'warehouse' ? ' (Warehouse)' : ''}</option>)}
          </select>
        </label>
        <label>Notes
          <input className="w-full border rounded-lg p-2 mt-1" value={notes} onChange={(e) => setNotes(e.target.value)}
                 placeholder="e.g. Urgent, customer waiting" />
        </label>
      </div>

      <ProductSearch onPick={addProduct} />

      <div className="space-y-3">
        {lines.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-400">
            උඩින් search කරලා items එකතු කරන්න. එතකොට වෙනත් locations වල තියෙන stock පෙනෙනවා.
          </div>
        )}

        {lines.map((l) => {
          const atTarget = l.avail?.find((a) => String(a.branch_id) === String(to))
          return (
            <div key={l.product.id} className="bg-white rounded-2xl border p-4">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="font-medium">{l.product.name} {l.product.strength}</div>
                  <div className="text-xs text-slate-500">{l.product.code} · {l.product.dosage_form}</div>
                </div>
                <label className="text-sm">Qty
                  <input type="number" min="1" value={l.qty} onChange={(e) => setQty(l.product.id, e.target.value)}
                         className="block w-24 border rounded-lg p-2 mt-1" />
                </label>
                <button type="button" onClick={() => remove(l.product.id)} className="text-red-500 mt-6"><Trash2 size={16} /></button>
              </div>

              <div className="mt-3 text-sm">
                <div className="text-slate-500 mb-1">වෙනත් locations වල stock (click කරලා තෝරන්න):</div>
                {l.avail === null && <div className="text-slate-400">Checking...</div>}
                {l.avail && l.avail.length === 0 && (
                  <div className="text-amber-700">වෙන කිසිම location එකක මේ item එකේ stock එකක් නැහැ.</div>
                )}
                <div className="flex flex-wrap gap-2">
                  {(l.avail || []).map((a) => (
                    <button type="button" key={a.branch_id} onClick={() => setTo(String(a.branch_id))}
                      className={`rounded-full border px-3 py-1 text-xs ${
                        String(a.branch_id) === String(to) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-blue-50'}`}>
                      {a.name} · {a.qty}
                    </button>
                  ))}
                </div>
                {to && l.avail && !atTarget && l.avail.length > 0 && (
                  <div className="text-amber-700 text-xs mt-2">තෝරපු location එකේ මේ item එකේ stock එකක් නැහැ.</div>
                )}
                {atTarget && Number(atTarget.qty) < l.qty && (
                  <div className="text-amber-700 text-xs mt-2">
                    තෝරපු location එකේ තියෙන්නේ {atTarget.qty} යි. ඒ අය අඩුවෙන් එවන්න පුළුවන්.
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex justify-end">
        <button disabled={busy}
          className="bg-[#0DBF70] hover:bg-[#08A65A] disabled:bg-slate-300 text-white rounded-xl px-6 py-2.5 font-semibold">
          {busy ? 'Sending...' : 'Send Request'}
        </button>
      </div>
    </form>
  )
}