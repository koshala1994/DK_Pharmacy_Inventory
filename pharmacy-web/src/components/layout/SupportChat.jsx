import { useEffect, useRef, useState } from 'react'
import {
  MessageCircle, X, Mic, Square, Trash2, Send, Star, CheckCircle2, Clock,
  Building2, MapPin, Phone, Headphones, AlertCircle, ChevronRight,
} from 'lucide-react'
import api from '../api' // oya axios instance eka (api.js). path/export wenas nam wenas karanna

// ---------- helpers ----------
const KEY_JOBS = 'crm_support_jobs'
const read = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f } catch { return f } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* ignore */ } }
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const MAX_SECONDS = 120

export default function SupportChat() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('new')                 // 'new' | 'jobs'
  const [jobs, setJobs] = useState(() => read(KEY_JOBS, []))
  const [form, setForm] = useState({ message: '' })
  const [profile, setProfile] = useState(null)          // { company, location, contact } - table eken
  const [profileState, setProfileState] = useState('idle') // idle | loading | ok | error
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(null)

  // voice recorder
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [audio, setAudio] = useState(null)              // { url, blob }
  const [micError, setMicError] = useState('')
  const recRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const audioUrls = useRef({})                          // jobId -> blob url (memory only)

  // feedback
  const [fb, setFb] = useState({ rating: 0, comment: '' })
  const [fbErr, setFbErr] = useState('')

  const pendingFeedback = jobs.find((j) => j.status === 'Resolved' && !j.feedback)

  useEffect(() => { write(KEY_JOBS, jobs) }, [jobs])

  // company / location / contact table eken (GET /api/support/profile)
  const loadProfile = () => {
    setProfileState('loading')
    api.get('/support/profile')
      .then(({ data }) => { setProfile(data); setProfileState('ok') })
      .catch(() => setProfileState('error'))
  }
  useEffect(() => { if (open && !profile && profileState !== 'loading') loadProfile() }, [open]) // eslint-disable-line
  useEffect(() => { if (pendingFeedback && open) setTab('jobs') }, [pendingFeedback, open])
  useEffect(() => () => stopRecording(true), []) // eslint-disable-line

  // ---------- recorder ----------
  const startRecording = async () => {
    setMicError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Me browser eke voice record karanna bae.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      chunksRef.current = []
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (rec._discard) return
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        setAudio({ blob, url: URL.createObjectURL(blob) })
      }
      rec.start()
      recRef.current = rec
      setRecording(true)
      setSeconds(0)
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) stopRecording()
          return s + 1
        })
      }, 1000)
    } catch {
      setMicError('Microphone permission denied. Browser settings walin allow karanna.')
    }
  }

  function stopRecording(discard = false) {
    clearInterval(timerRef.current)
    const rec = recRef.current
    if (rec && rec.state !== 'inactive') { rec._discard = discard; rec.stop() }
    recRef.current = null
    setRecording(false)
  }

  const removeAudio = () => { if (audio) URL.revokeObjectURL(audio.url); setAudio(null); setSeconds(0) }

  // ---------- submit ----------
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!profile) e.profile = 'Company details load wela nehe'
    if (!form.message.trim() && !audio) e.message = 'Message ekak liyanna, nathnam voice record karanna'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = (ev) => {
    ev.preventDefault()
    if (pendingFeedback || recording || !validate()) return
    const id = `JOB-${String(jobs.length + 1).padStart(4, '0')}`
    const job = {
      id, company: profile.company, location: profile.location, contact: profile.contact,
      message: form.message.trim(), hasVoice: !!audio, voiceSeconds: audio ? seconds : 0,
      status: 'Open', createdAt: new Date().toISOString(), feedback: null,
    }
    // TODO: support site ekata yawanna (API ekak hadapu passe):
    // const fd = new FormData()
    // fd.append('company', job.company); fd.append('location', job.location)
    // fd.append('contact', job.contact); fd.append('message', job.message)
    // if (audio) fd.append('voice', audio.blob, 'voice.webm')
    // await api.post('/support/jobs', fd)
    if (audio) audioUrls.current[id] = audio.url
    setJobs((j) => [job, ...j])
    setForm({ message: '' })
    setAudio(null); setSeconds(0); setErrors({}); setSent(id)
    setTimeout(() => setSent(null), 4000)
    setTab('jobs')
  }

  // demo only: support site eken status eka "Resolved" wenakota
  const markResolved = (id) => setJobs((js) => js.map((j) => (j.id === id ? { ...j, status: 'Resolved' } : j)))

  const submitFeedback = (ev) => {
    ev.preventDefault()
    if (!fb.rating) return setFbErr('Rating ekak (stars) dene one')
    if (fb.comment.trim().length < 3) return setFbErr('Feedback comment ekak liyanna')
    setJobs((js) => js.map((j) => (j.id === pendingFeedback.id
      ? { ...j, status: 'Closed', feedback: { ...fb, comment: fb.comment.trim(), at: new Date().toISOString() } }
      : j)))
    setFb({ rating: 0, comment: '' }); setFbErr('')
    // TODO: await api.post(`/support/jobs/${id}/feedback`, ...)
  }

  const input = (err) =>
    `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/30 ${err ? 'border-red-400' : 'border-slate-300 focus:border-indigo-500'}`

  const badge = {
    Open: 'bg-amber-100 text-amber-700',
    Resolved: 'bg-sky-100 text-sky-700',
    Closed: 'bg-emerald-100 text-emerald-700',
  }

  return (
    <>
            {/* side tab: madhyaye, right edge eke. click karama show / hide */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Hide support chat' : 'Show support chat'}
        className={`fixed top-1/2 z-[70] flex -translate-y-1/2 flex-col items-center gap-2 rounded-l-xl bg-indigo-600 px-2.5 py-3.5 text-white shadow-lg shadow-indigo-600/40 transition-all duration-300 hover:bg-indigo-700 ${open ? 'right-[min(370px,calc(100vw-3rem))]' : 'right-0'}`}
      >
        {open ? <ChevronRight size={20} /> : <MessageCircle size={22} />}
        {!open && (
          <span className="rotate-180 text-xs font-semibold tracking-wider [writing-mode:vertical-rl]">Support</span>
        )}
        {!open && pendingFeedback && (
          <span className="absolute -left-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-red-500" />
        )}
      </button>

      {/* panel: dakunin slide wela enawa */}
      <div
        className={`fixed right-0 top-1/2 z-[70] flex h-[560px] max-h-[calc(100vh-4rem)] w-[370px] max-w-[calc(100vw-3rem)] -translate-y-1/2 flex-col overflow-hidden rounded-l-2xl border border-r-0 border-slate-200 bg-white shadow-2xl transition-[transform,visibility] duration-300 ${open ? 'translate-x-0 visible' : 'translate-x-full invisible'}`}>
        {/* header */}
          <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20"><Headphones size={18} /></div>
            <div className="flex-1">
              <div className="text-sm font-semibold">DK Solution Support</div>
              <div className="text-xs text-white/80">Apita message ekak / voice ekak yawanna</div>
            </div>
            <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-white/20"><X size={18} /></button>
          </div>

          {/* tabs */}
          <div className="flex border-b border-slate-200 text-sm">
            {[['new', 'New request'], ['jobs', `My requests (${jobs.length})`]].map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`flex-1 py-2.5 font-medium transition ${tab === k ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {/* ---------- NEW REQUEST ---------- */}
            {tab === 'new' && (
              <form onSubmit={submit} className="space-y-3">
                {pendingFeedback && (
                  <div className="flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span><b>{pendingFeedback.id}</b> ekata feedback ekak dunnama witharai aluth request ekak yawanna puluwan.{' '}
                      <button type="button" className="underline" onClick={() => setTab('jobs')}>Feedback denna</button></span>
                  </div>
                )}

                {/* company details: table eken auto (edit karanna bae) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {profileState === 'loading' && <div className="animate-pulse text-xs text-slate-400">Company details load wenawa...</div>}
                  {profileState === 'error' && (
                    <div className="flex items-center justify-between text-xs text-red-500">
                      Company details load wuna na.
                      <button type="button" onClick={loadProfile} className="underline">Retry</button>
                    </div>
                  )}
                  {profileState === 'ok' && profile && (
                    <div className="space-y-1.5 text-sm text-slate-700">
                      <div className="flex items-center gap-2"><Building2 size={14} className="text-slate-400" /><span className="font-medium">{profile.company}</span></div>
                      <div className="flex items-center gap-2"><MapPin size={14} className="text-slate-400" />{profile.location}</div>
                      <div className="flex items-center gap-2"><Phone size={14} className="text-slate-400" />{profile.contact}</div>
                    </div>
                  )}
                </div>

                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-600">Message or Voice</span>
                  <textarea value={form.message} onChange={set('message')} rows={3} placeholder="Oyage awula liyanna..."
                    className={input(errors.message) + ' resize-none'} />

                  {/* voice recorder */}
                  <div className="mt-2 rounded-lg border border-dashed border-slate-300 p-2.5">
                    {!recording && !audio && (
                      <button type="button" onClick={startRecording}
                        className="flex w-full items-center justify-center gap-2 rounded-md py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
                        <Mic size={16} /> Voice message ekak record karanna
                      </button>
                    )}
                    {recording && (
                      <div className="flex items-center gap-3">
                        <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" /><span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" /></span>
                        <span className="flex-1 text-sm tabular-nums text-slate-700">Recording... {fmt(seconds)} / {fmt(MAX_SECONDS)}</span>
                        <button type="button" onClick={() => stopRecording()} className="flex items-center gap-1 rounded-md bg-red-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-600">
                          <Square size={12} /> Stop
                        </button>
                      </div>
                    )}
                    {audio && !recording && (
                      <div className="flex items-center gap-2">
                        <audio src={audio.url} controls className="h-9 min-w-0 flex-1" />
                        <button type="button" onClick={removeAudio} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                    {micError && <div className="mt-1 text-xs text-red-500">{micError}</div>}
                  </div>
                  {errors.message && <span className="text-xs text-red-500">{errors.message}</span>}
                </div>

                <button type="submit" disabled={!!pendingFeedback || recording || profileState !== 'ok'}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                  <Send size={16} /> Send to Support
                </button>
              </form>
            )}

            {/* ---------- MY REQUESTS ---------- */}
            {tab === 'jobs' && (
              <div className="space-y-3">
                {sent && (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                    <CheckCircle2 size={16} /> <b>{sent}</b> yawwa. Support team eka reply karanawa.
                  </div>
                )}

                {jobs.length === 0 && (
                  <div className="py-12 text-center text-sm text-slate-400">Thama request ekak nehe.</div>
                )}

                {jobs.map((j) => (
                  <div key={j.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">{j.id}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge[j.status]}`}>{j.status}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{j.company} · {j.location} · {j.contact}</div>
                    {j.message && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-700">{j.message}</p>}
                    {j.hasVoice && (
                      audioUrls.current[j.id]
                        ? <audio src={audioUrls.current[j.id]} controls className="mt-2 h-9 w-full" />
                        : <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Mic size={13} /> Voice message ({fmt(j.voiceSeconds)})</div>
                    )}
                    <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                      <Clock size={12} /> {new Date(j.createdAt).toLocaleString()}
                    </div>

                    {j.status === 'Open' && (
                      <button onClick={() => markResolved(j.id)} className="mt-2 text-xs text-slate-400 underline hover:text-slate-600">
                        (demo) Mark as resolved
                      </button>
                    )}

                    {/* mandatory feedback */}
                    {pendingFeedback?.id === j.id && (
                      <form onSubmit={submitFeedback} className="mt-3 space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/60 p-3">
                        <div className="text-sm font-semibold text-indigo-900">Me job eka gana feedback ekak denna <span className="text-red-500">*</span></div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button type="button" key={n} onClick={() => setFb((f) => ({ ...f, rating: n }))}>
                              <Star size={24} className={n <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                            </button>
                          ))}
                        </div>
                        <textarea value={fb.comment} onChange={(e) => setFb((f) => ({ ...f, comment: e.target.value }))}
                          rows={2} placeholder="Service eka kohomada?" className={input(false) + ' resize-none bg-white'} />
                        {fbErr && <div className="text-xs text-red-500">{fbErr}</div>}
                        <button className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Submit feedback</button>
                      </form>
                    )}

                    {j.feedback && (
                      <div className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">
                        <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} size={13} className={n <= j.feedback.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                        ))}</div>
                        <div className="mt-1">{j.feedback.comment}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
    </>
  )
}