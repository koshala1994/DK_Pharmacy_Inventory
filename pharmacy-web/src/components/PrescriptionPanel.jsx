import { useEffect, useState } from 'react'
import { ScanLine, FileText, X } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../store/auth'
import { compressImage } from '../lib/image'
import PrescriptionReview from './PrescriptionReview'

const errText = (ex) =>
  ex.response?.data?.errors
    ? Object.values(ex.response.data.errors).flat().join(' ')
    : ex.response?.data?.message || ex.message

export default function PrescriptionPanel({ fileRef, onApply }) {
  const can = useAuth((s) => s.can)
  const canUpload = can('pos.prescription.upload')
  const canVerify = can('pos.prescription.verify')
  const canSee = canUpload || canVerify || can('pos.prescription.view')

  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [review, setReview] = useState(null)
  const [pending, setPending] = useState([])

  const loadPending = () => {
    if (!canSee) return
    api.get('/prescriptions', { params: { status: 'open' } })
      .then((r) => setPending(r.data.data)).catch(() => {})
  }
  useEffect(() => { loadPending() }, [])

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setBusy(true); setErr('')
    try {
      const small = await compressImage(file)
      const fd = new FormData()
      fd.append('image', small)
      const { data } = await api.post('/prescriptions/scan', fd, { timeout: 150000 })
      setReview(data)
      loadPending()
    } catch (ex) {
      setErr(errText(ex))
    } finally {
      setBusy(false)
    }
  }

  async function open(id) {
    try {
      const { data } = await api.get(`/prescriptions/${id}`)
      setReview(data)
    } catch (ex) {
      setErr(errText(ex))
    }
  }

  async function discard(id) {
    if (!confirm('මේ prescription එක discard කරන්නද?')) return
    try { await api.post(`/prescriptions/${id}/discard`); loadPending() }
    catch (ex) { setErr(errText(ex)) }
  }

  return (
    <>
      <div className="bg-white rounded-2xl border overflow-hidden">
        <div className="bg-blue-500 text-white px-4 py-2.5 font-semibold">✦ AI Prescription Scanner</div>

        <div className="p-4 space-y-3">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />

          {busy ? (
            <div className="py-10 text-center text-blue-600 animate-pulse">
              AI එක prescription එක කියවනවා... (තත්පර 10–30)
            </div>
          ) : canUpload ? (
            <button onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-blue-300 rounded-xl py-8 text-blue-600 flex flex-col items-center gap-2 hover:bg-blue-50">
              <ScanLine size={30} /> Upload or capture a prescription
            </button>
          ) : (
            <div className="text-sm text-slate-500 text-center py-4">Prescription upload කරන්න ඔබට අවසර නැහැ.</div>
          )}

          {err && <div className="bg-red-50 text-red-700 text-sm rounded-lg p-2">{err}</div>}

          <div className="text-xs bg-amber-50 text-amber-800 rounded-lg p-2">
            AI result එක වැරදි වෙන්න පුළුවන්. Pharmacist verify නොකර POS එකට add කරන්න බැහැ.
          </div>

          {pending.length > 0 && (
            <div>
              <div className="text-sm font-semibold text-slate-700 mb-1">Pending prescriptions ({pending.length})</div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {pending.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 border rounded-lg px-2.5 py-1.5 text-sm">
                    <FileText size={16} className="text-slate-400" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{p.rx_no}
                        {p.status === 'failed' && <span className="ml-2 text-xs bg-red-100 text-red-700 rounded px-1.5">AI failed</span>}
                      </div>
                      <div className="text-xs text-slate-500">
                        {p.uploader?.name || '-'} · {new Date(p.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <button onClick={() => open(p.id)} className="text-blue-600 text-xs font-semibold">Review</button>
                    <button onClick={() => discard(p.id)} className="text-slate-400 hover:text-red-500"><X size={14} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {review && (
        <PrescriptionReview
          rx={review}
          canVerify={canVerify}
          onClose={() => { setReview(null); loadPending() }}
          onApply={(lines, rx) => { onApply(lines, rx); setReview(null); loadPending() }}
        />
      )}
    </>
  )
}