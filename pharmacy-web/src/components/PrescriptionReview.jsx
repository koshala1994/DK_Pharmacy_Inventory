import { useEffect, useState } from 'react'
import { X, Trash2, ZoomIn, ZoomOut, Search, AlertTriangle } from 'lucide-react'
import api from '../api/client'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const CONF = { high: 'bg-green-100 text-green-700', medium: 'bg-amber-100 text-amber-800', low: 'bg-red-100 text-red-700' }

// FEFO පිළිවෙළට batches වලට qty බෙදනවා
function allocate(product, qty) {
  const alloc = []
  let need = qty
  for (const b of product?.batches || []) {
    if (need <= 0) break
    const q = Math.min(need, b.qty_on_hand)
    if (q > 0) { alloc.push({ batch: b, qty: q }); need -= q }
  }
  return { alloc, short: Math.max(need, 0) }
}

export default function PrescriptionReview({ rx, canVerify, onClose, onApply }) {
  const [imgUrl, setImgUrl] = useState(null)
  const [zoom, setZoom] = useState(1)

  const [rows, setRows] = useState(() =>
    (rx.items || []).map((it, i) => ({
      key: `a${i}`,
      text: it.text, name: it.name, strength: it.strength,
      directions: it.directions, confidence: it.confidence,
      candidates: it.candidates || [],
      productId: it.suggested_id ?? '',
      qty: it.qty ?? it.qty_calc ?? 1,
    }))
  )
  const [patient, setPatient] = useState(rx.patient_name || '')
  const [doctor, setDoctor] = useState(rx.doctor_name || '')
  const [ok, setOk] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  // අතින් medicine එකතු කරන search
  const [q, setQ] = useState('')
  const [found, setFound] = useState([])

  useEffect(() => {
    let url
    api.get(`/prescriptions/${rx.id}/image`, { responseType: 'blob' })
      .then((r) => { url = URL.createObjectURL(r.data); setImgUrl(url) })
      .catch(() => {})
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [rx.id])

  useEffect(() => {
    if (!q.trim()) { setFound([]); return }
    const t = setTimeout(() => {
      api.get('/pos/products', { params: { q } }).then((r) => setFound(r.data)).catch(() => setFound([]))
    }, 200)
    return () => clearTimeout(t)
  }, [q])

  const setRow = (key, patch) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const removeRow = (key) => setRows((rs) => rs.filter((r) => r.key !== key))

  function addManual(p) {
    setRows((rs) => [...rs, {
      key: `m${Date.now()}`, text: '(අතින් එකතු කළා)', name: p.name, strength: p.strength,
      directions: null, confidence: 'high', candidates: [p], productId: p.id, qty: 1,
    }])
    setQ(''); setFound([])
  }

  const resolved = rows.map((r) => {
    const product = r.candidates.find((c) => String(c.id) === String(r.productId)) || null
    const { alloc, short } = product ? allocate(product, Number(r.qty) || 0) : { alloc: [], short: 0 }
    return { r, product, alloc, short }
  })

  async function apply() {
    setErr('')
    const lines = resolved.flatMap(({ product, alloc }) => alloc.map((a) => ({ p: product, b: a.batch, qty: a.qty })))
    if (!lines.length) return setErr('POS එකට එකතු කරන්න medicine එකක්වත් නැහැ (stock තියෙන ඒවා තෝරන්න).')
    if (!ok) return setErr('Prescription එක පරීක්ෂා කළා කියලා tick කරන්න.')

    setBusy(true)
    try {
      await api.post(`/prescriptions/${rx.id}/verify`, {
        patient_name: patient || null,
        doctor_name: doctor || null,
        items: lines.map((l) => ({ batch_id: l.b.id, qty: l.qty })),
      })
      onApply(lines, rx)
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Verify කරන්න බැරි වුණා.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[94vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-bold text-lg">Verify Prescription · {rx.rx_no}</h3>
          <button onClick={onClose}><X /></button>
        </div>

        {rx.status === 'failed' && (
          <div className="mx-4 mt-3 bg-red-50 text-red-700 text-sm rounded-xl p-3 flex gap-2">
            <AlertTriangle size={18} className="shrink-0" />
            <div>
              AI එකට prescription එක කියවන්න බැරි වුණා ({rx.ai_error}). Image එක බලලා පහළින් medicines අතින් එකතු කරන්න.
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4 p-4 overflow-hidden flex-1 min-h-0">
          {/* image */}
          <div className="border rounded-xl bg-slate-100 flex flex-col min-h-0">
            <div className="flex items-center gap-2 p-2 border-b bg-white rounded-t-xl text-sm">
              <button onClick={() => setZoom((z) => Math.max(1, z - 0.5))} className="border rounded p-1"><ZoomOut size={16} /></button>
              <button onClick={() => setZoom((z) => Math.min(4, z + 0.5))} className="border rounded p-1"><ZoomIn size={16} /></button>
              <span className="text-slate-500">{Math.round(zoom * 100)}%</span>
            </div>
            <div className="overflow-auto flex-1">
              {imgUrl
                ? <img src={imgUrl} alt="prescription" style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} />
                : <div className="p-10 text-center text-slate-400">Loading image...</div>}
            </div>
          </div>

          {/* items */}
          <div className="overflow-y-auto space-y-3 pr-1">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label>Patient
                <input value={patient} onChange={(e) => setPatient(e.target.value)} className="w-full border rounded-lg p-2 mt-1" />
              </label>
              <label>Doctor
                <input value={doctor} onChange={(e) => setDoctor(e.target.value)} className="w-full border rounded-lg p-2 mt-1" />
              </label>
            </div>

            {resolved.length === 0 && (
              <div className="text-sm text-slate-500 border rounded-xl p-4 text-center">
                AI එක medicines කිසිවක් හඳුනාගත්තේ නැහැ. පහළින් අතින් එකතු කරන්න.
              </div>
            )}

            {resolved.map(({ r, product, alloc, short }) => (
              <div key={r.key} className="border rounded-xl p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-500">Prescription එකේ:</div>
                    <div className="font-mono text-sm break-words">{r.text || r.name}</div>
                    {r.directions && <div className="text-xs text-slate-500 mt-0.5">{r.directions}</div>}
                  </div>
                  <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${CONF[r.confidence] || ''}`}>{r.confidence}</span>
                  <button onClick={() => removeRow(r.key)} className="text-red-500"><Trash2 size={16} /></button>
                </div>

                <div className="flex gap-2">
                  <select value={r.productId} onChange={(e) => setRow(r.key, { productId: e.target.value })}
                          className="flex-1 min-w-0 border rounded-lg p-2 text-sm">
                    <option value="">— skip / හොයාගත්තේ නැහැ —</option>
                    {r.candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.strength} · {c.dosage_form} · stock {c.stock_qty}
                      </option>
                    ))}
                  </select>
                  <input type="number" min="1" value={r.qty}
                         onChange={(e) => setRow(r.key, { qty: Math.max(1, Number(e.target.value) || 1) })}
                         className="w-20 border rounded-lg p-2 text-sm" />
                </div>

                {product && (
                  <div className="text-xs text-slate-600">
                    {alloc.length > 0
                      ? alloc.map((a) => `Batch ${a.batch.batch_no} × ${a.qty} @ ${money(a.batch.selling_price)}`).join(' · ')
                      : 'Stock නැහැ'}
                    {short > 0 && <span className="text-red-600 font-medium"> · stock {short}ක් මදි</span>}
                    {product.requires_prescription && <span className="ml-2 bg-amber-100 text-amber-800 rounded px-1.5">Rx</span>}
                  </div>
                )}
                {!r.productId && r.candidates.length === 0 && (
                  <div className="text-xs text-amber-700">Products වල නොගැලපුණා. පහළින් අතින් search කරලා එකතු කරන්න.</div>
                )}
              </div>
            ))}

            {/* manual add */}
            <div className="relative">
              <div className="flex items-center gap-2 border rounded-xl px-3 py-2 text-sm">
                <Search size={16} className="text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)}
                       placeholder="Medicine එකක් අතින් එකතු කරන්න (stock තියෙන)..." className="w-full outline-none" />
              </div>
              {found.length > 0 && (
                <div className="absolute left-0 right-0 bottom-full mb-1 bg-white border rounded-xl shadow-lg z-10 max-h-56 overflow-y-auto">
                  {found.map((p) => (
                    <button key={p.id} onClick={() => addManual(p)}
                            className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b last:border-b-0 text-sm">
                      <b>{p.name} {p.strength}</b>{' '}
                      <span className="text-xs text-slate-500">
                        {p.dosage_form} · stock {p.batches.reduce((a, b) => a + b.qty_on_hand, 0)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {canVerify ? (
              <label className="flex items-start gap-2 text-sm bg-slate-50 rounded-lg p-3 cursor-pointer">
                <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1" />
                මම prescription image එක සමඟ medicines, strength සහ quantities පරීක්ෂා කළා.
              </label>
            ) : (
              <div className="text-sm bg-amber-50 text-amber-800 rounded-lg p-3">
                ඔබට verify කරන්න අවසර නැහැ. Prescription එක save වෙලා <b>Pending prescriptions</b> list එකේ තියෙනවා.
                Pharmacist කෙනෙකුට ඒක verify කරලා POS එකට add කරන්න පුළුවන්.
              </div>
            )}

            {err && <div className="bg-red-50 text-red-700 text-sm rounded-lg p-2">{err}</div>}
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t">
          <button onClick={onClose} className="px-4 py-2 rounded-lg">{canVerify ? 'Cancel' : 'Close'}</button>
          {canVerify && (
            <button disabled={busy || !ok} onClick={apply}
              className="bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
              {busy ? 'Saving...' : 'Verify & Add to POS'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}