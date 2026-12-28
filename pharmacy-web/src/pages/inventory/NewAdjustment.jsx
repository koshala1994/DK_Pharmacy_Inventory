import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Trash2, AlertTriangle } from 'lucide-react'
import api from '../../api/client'
import { useBranch } from '../../store/branch'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const today = () => new Date().toLocaleDateString('en-CA')
const daysTo = (d) => Math.ceil((new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000)

const REASONS = [
  ['count', 'Stock take correction'], ['damaged', 'Damaged'], ['expired', 'Expired write-off'],
  ['lost', 'Lost / Theft'], ['found', 'Found / Surplus'], ['sample', 'Free sample / Internal use'], ['other', 'Other'],
]
const SCOPES = [['all', 'All stock'], ['expired', 'Expired'], ['near', 'Expiring ≤ 90 days']]

function Picker({ picked, onPick, onPickAllExpired }) {
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('all')
  const [res, setRes] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!open) return
    setLoading(true)
    const t = setTimeout(() => {
      api.get('/adjustments/batches', { params: { q, scope } })
        .then((r) => { setRes(r.data); setErr('') })
        .catch((ex) => setErr(`Load වුණේ නැහැ (${ex.response?.status || 'network'}): ${ex.response?.data?.message || ex.message}`))
        .finally(() => setLoading(false))
    }, 150)
    return () => clearTimeout(t)
  }, [q, scope, open])

  return (
    <div className="relative">
      <div className="flex gap-1 mb-2 text-sm">
        {SCOPES.map(([k, l]) => (
          <button type="button" key={k} onClick={() => { setScope(k); setOpen(true) }}
            className={`px-3 py-1.5 rounded-lg border ${scope === k ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white text-slate-600'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white">
        <Search size={18} className="text-slate-400" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
          placeholder="Product එකක් search කරන්න (qty 0 batches ඇතුළුව), නැත්නම් උඩින් Expired / Near expiry තෝරන්න..."
          className="w-full outline-none" />
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-[26rem] overflow-y-auto">
          <div className="sticky top-0 bg-slate-50 border-b px-4 py-2 text-xs text-slate-500 flex items-center gap-3">
            <span>{loading ? 'Loading...' : `${res.length} batches`}{res.length >= 300 && ' · තව බලන්න search කරන්න'}</span>
            {scope === 'expired' && res.length > 0 && (
              <button type="button" onMouseDown={(e) => { e.preventDefault(); onPickAllExpired(res); setOpen(false) }}
                className="ml-auto bg-red-600 text-white rounded-lg px-3 py-1 font-semibold">
                Add all {res.length} expired
              </button>
            )}
          </div>
          {err && <div className="px-4 py-3 text-sm text-red-600">{err}</div>}
          {!err && !loading && res.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">Batches නැහැ.</div>}

          {res.map((b) => {
            const d = daysTo(b.expiry_date)
            const added = picked.has(b.id)
            return (
              <button type="button" key={b.id} disabled={added}
                onMouseDown={(e) => { e.preventDefault(); onPick(b) }}
                className="w-full text-left px-4 py-2 border-b last:border-b-0 hover:bg-blue-50 disabled:bg-green-50 flex items-center gap-3 text-sm">
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{b.product.name} {b.product.strength}
                    <span className="ml-2 text-xs text-slate-500">{b.product.dosage_form}</span></div>
                  <div className="text-xs text-slate-500">
                    Batch {b.batch_no} · Exp {b.expiry_date}{' '}
                    {d < 0
                      ? <span className="bg-red-100 text-red-700 rounded px-1.5">Expired</span>
                      : d <= 90 && <span className="bg-amber-100 text-amber-800 rounded px-1.5">{d}d</span>}
                  </div>
                </div>
                <div className="text-right whitespace-nowrap">
                  <div>System: <b>{b.qty_on_hand}</b></div>
                  <div className="text-xs text-slate-400">cost {money(b.cost_price)}</div>
                </div>
                {added && <span className="text-green-600 text-xs">✓</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function NewAdjustment() {
  const navigate = useNavigate()
  const branchId = useBranch((s) => s.branchId)

  const [mode, setMode] = useState('count')           // count | change
  const [reason, setReason] = useState('count')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState([])              // { batch, value, note }
  const [busy, setBusy] = useState(false)
  const [errs, setErrs] = useState([])

  // location මාරු වුණාම lines clear
  useEffect(() => { setLines([]) }, [branchId])

  const picked = new Set(lines.map((l) => l.batch.id))

  const defaultValue = (b) => (mode === 'count' ? b.qty_on_hand : '')

  function addBatch(b) {
    setLines((ls) => (ls.some((l) => l.batch.id === b.id) ? ls : [...ls, { batch: b, value: defaultValue(b), note: '' }]))
  }

  // Expired ඔක්කොම write-off: count → 0, change → -qty
  function addAllExpired(batches) {
    setReason('expired')
    setLines((ls) => {
      const have = new Set(ls.map((l) => l.batch.id))
      const add = batches.filter((b) => !have.has(b.id))
        .map((b) => ({ batch: b, value: mode === 'count' ? 0 : -b.qty_on_hand, note: '' }))
      return [...ls, ...add]
    })
  }

  function switchMode(m) {
    if (m === mode) return
    setMode(m)
    setLines((ls) => ls.map((l) => ({ ...l, value: m === 'count' ? l.batch.qty_on_hand : '' })))
  }

  const setVal = (id, v) => setLines((ls) => ls.map((l) => (l.batch.id === id ? { ...l, value: v } : l)))
  const setNote = (id, v) => setLines((ls) => ls.map((l) => (l.batch.id === id ? { ...l, note: v } : l)))
  const remove = (id) => setLines((ls) => ls.filter((l) => l.batch.id !== id))

  const calc = (l) => {
    const before = l.batch.qty_on_hand
    const v = l.value === '' ? null : Number(l.value)
    const valid = v !== null && Number.isInteger(v)
    const after = !valid ? before : mode === 'count' ? v : before + v
    return { before, after, diff: after - before, bad: valid && after < 0, invalid: l.value !== '' && !valid }
  }

  const rows = lines.map((l) => ({ l, ...calc(l) }))
  const changedRows = rows.filter((r) => r.diff !== 0)
  const impact = changedRows.reduce((a, r) => a + r.diff * Number(r.l.batch.cost_price || 0), 0)

  async function submit(e) {
    e.preventDefault()
    setErrs([])
    if (!lines.length) return setErrs(['අඩුම තරමින් batch එකක් එකතු කරන්න.'])
    if (rows.some((r) => r.invalid)) return setErrs(['Qty වල පූර්ණ සංඛ්‍යා (integers) විතරක් දාන්න.'])
    if (rows.some((r) => r.bad)) return setErrs(['තියෙන stock එකට වඩා අඩු කරන්න බැහැ (ඍණ වෙනවා).'])
    if (!changedRows.length) return setErrs(['වෙනස් කරන්න qty එකක්වත් නැහැ.'])

    setBusy(true)
    try {
      await api.post('/adjustments', {
        reason, mode, notes: notes || null,
        items: changedRows.map((r) => ({
          batch_id: r.l.batch.id,
          value: Number(r.l.value),
          expected_qty: mode === 'count' ? r.l.batch.qty_on_hand : undefined,
          note: r.l.note || undefined,
        })),
      })
      navigate('/inventory/adjustments')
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
        <h1 className="text-2xl font-bold text-blue-950">New Stock Adjustment</h1>
        <p className="text-sm text-slate-500">
          මේ location එකේ stock නිවැරදි කරනවා. Save කළාම Bin Card එකටත් එනවා, ඒ නිසා edit/delete කරන්න බැහැ. වැරදුණොත් අලුත් adjustment එකක් කරන්න.
        </p>
      </div>

      {errs.length > 0 && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 space-y-1">
          {errs.map((m, i) => <div key={i}>{m}</div>)}
        </div>
      )}

      <div className="bg-white rounded-2xl border p-4 grid md:grid-cols-3 gap-4 text-sm">
        <div>
          <div className="mb-1 text-slate-600">Mode</div>
          <div className="flex rounded-xl border overflow-hidden">
            {[['count', 'Count (stock take)'], ['change', 'Change (+ / −)']].map(([k, l]) => (
              <button type="button" key={k} onClick={() => switchMode(k)}
                className={`flex-1 py-2 ${mode === k ? 'bg-blue-600 text-white font-semibold' : 'bg-white text-slate-600'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {mode === 'count' ? 'ගණන් කරපු qty එක ගහන්න. වෙනස system එක ගණන් කරනවා.' : '"-3" = 3ක් අඩු, "5" = 5ක් වැඩි.'}
          </div>
        </div>
        <label className="block">Reason *
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full border rounded-lg p-2 mt-1">
            {REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="block">Notes
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border rounded-lg p-2 mt-1"
                 placeholder="e.g. Stock take 24 Dec, rack B" />
        </label>
      </div>

      <Picker picked={picked} onPick={addBatch} onPickAllExpired={addAllExpired} />

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['#', 'Product', 'Batch', 'Expiry', 'System qty', mode === 'count' ? 'Counted qty' : 'Change (+/−)', 'New qty', 'Diff', 'Value', 'Note', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {lines.length === 0 && (
              <tr><td colSpan={11} className="p-10 text-center text-slate-400">උඩින් search කරලා / Expired තෝරලා batches එකතු කරන්න.</td></tr>
            )}
            {rows.map(({ l, before, after, diff, bad, invalid }, i) => (
              <tr key={l.batch.id} className="border-t">
                <td className="p-3">{i + 1}</td>
                <td className="p-3">
                  <div className="font-medium">{l.batch.product.name} {l.batch.product.strength}</div>
                  <div className="text-xs text-slate-500">{l.batch.product.code}</div>
                </td>
                <td className="p-3">{l.batch.batch_no}</td>
                <td className="p-3">
                  {l.batch.expiry_date}
                  {l.batch.expiry_date < today() && <span className="ml-1 text-xs bg-red-100 text-red-700 rounded px-1.5">Expired</span>}
                </td>
                <td className="p-3 font-medium">{before}</td>
                <td className="p-3">
                  <input type="number" step="1" min={mode === 'count' ? 0 : undefined} value={l.value}
                    onChange={(e) => setVal(l.batch.id, e.target.value)}
                    className={`w-24 border rounded-lg p-2 ${bad || invalid ? 'border-red-400' : ''}`} />
                </td>
                <td className="p-3 font-semibold">{bad ? <AlertTriangle size={16} className="text-red-500" /> : after}</td>
                <td className={`p-3 font-semibold ${diff < 0 ? 'text-red-600' : diff > 0 ? 'text-green-600' : 'text-slate-400'}`}>
                  {diff > 0 ? `+${diff}` : diff}
                </td>
                <td className={`p-3 whitespace-nowrap ${diff < 0 ? 'text-red-600' : ''}`}>
                  {diff === 0 ? '-' : money(diff * Number(l.batch.cost_price || 0))}
                </td>
                <td className="p-3">
                  <input value={l.note} onChange={(e) => setNote(l.batch.id, e.target.value)}
                    className="w-40 border rounded-lg p-2" placeholder="optional" />
                </td>
                <td className="p-3">
                  <button type="button" onClick={() => remove(l.batch.id)} className="text-red-500"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm text-slate-600">
          වෙනස් වෙන batches: <b>{changedRows.length}</b> ·
          {' '}Cost value impact: <b className={impact < 0 ? 'text-red-600' : ''}>{money(impact)}</b>
        </div>
        <button disabled={busy}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-6 py-2.5 font-semibold">
          {busy ? 'Saving...' : 'Save adjustment'}
        </button>
      </div>
    </form>
  )
}