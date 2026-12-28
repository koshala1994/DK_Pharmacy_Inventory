import { useEffect, useRef, useState } from 'react'
import {
  MessageCircle, X, Mic, Square, Trash2, Send, Star, CheckCircle2, Clock,
  Building2, MapPin, Phone, Headphones, AlertCircle, ChevronRight, ChevronLeft,
} from 'lucide-react'
import api from '../api/client'
import { useBranch } from '../store/branch'

// ---------- helpers ----------
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const MAX_SECONDS = 120
const POLL_MS = 10000
const CHAT_POLL_MS = 5000

const STATUS_LABEL = {
  open: 'Open',
  assigned: 'Assigned',
  in_progress: 'In progress',
  awaiting_feedback: 'Feedback needed',
  finishing: 'Finishing',
  resolved: 'Completed',
}
const BADGE = {
  open: 'bg-amber-100 text-amber-700',
  assigned: 'bg-sky-100 text-sky-700',
  in_progress: 'bg-violet-100 text-violet-700',
  awaiting_feedback: 'bg-red-100 text-red-700',
  finishing: 'bg-indigo-100 text-indigo-700',
  resolved: 'bg-emerald-100 text-emerald-700',
}
const jobNo = (j) => `#J-${j.remote_ref || j.id}`
const inputCls = (err) =>
  `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/30 ${err ? 'border-red-400' : 'border-slate-300 focus:border-indigo-500'}`

// ---------- voice recorder hook ----------
function useRecorder() {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [audio, setAudio] = useState(null) // { blob, url }
  const [micError, setMicError] = useState('')
  const recRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)

  const stop = (discard = false) => {
    clearInterval(timerRef.current)
    const rec = recRef.current
    if (rec && rec.state !== 'inactive') { rec._discard = discard; rec.stop() }
    recRef.current = null
    setRecording(false)
  }

  const start = async () => {
    setMicError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Me browser eke voice record karanna bae (https:// ho localhost one).')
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
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch {
      setMicError('Microphone permission denied. Browser settings walin allow karanna.')
    }
  }

  // 2 minutes giyama auto stop
  useEffect(() => { if (recording && seconds >= MAX_SECONDS) stop() }, [seconds, recording])
  useEffect(() => () => stop(true), []) // eslint-disable-line

  const reset = () => {
    if (audio) URL.revokeObjectURL(audio.url)
    setAudio(null)
    setSeconds(0)
  }

  return { recording, seconds, audio, micError, start, stop, reset }
}

// ---------- recorder UI bits ----------
function RecorderStatus({ rec }) {
  if (!rec.recording && !rec.audio && !rec.micError) return null
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-2">
      {rec.recording && (
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
          </span>
          <span className="flex-1 text-sm tabular-nums text-slate-700">Recording... {fmt(rec.seconds)} / {fmt(MAX_SECONDS)}</span>
        </div>
      )}
      {rec.audio && !rec.recording && (
        <div className="flex items-center gap-2">
          <audio src={rec.audio.url} controls className="h-9 min-w-0 flex-1" />
          <button type="button" onClick={rec.reset} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" title="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      )}
      {rec.micError && <div className="text-xs text-red-500">{rec.micError}</div>}
    </div>
  )
}

function MicButton({ rec }) {
  if (rec.recording) {
    return (
      <button type="button" onClick={() => rec.stop()} title="Stop"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600">
        <Square size={16} />
      </button>
    )
  }
  return (
    <button type="button" onClick={rec.start} disabled={!!rec.audio} title="Voice record karanna"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40">
      <Mic size={20} />
    </button>
  )
}

// ---------- chat thread (job ekakata) ----------
function ChatThread({ ticket, onStatus }) {
  const [msgs, setMsgs] = useState([])
  const [events, setEvents] = useState([])
  const [temps, setTemps] = useState([])          // යවමින් ඉන්න messages (server list එකට එනකම්)
  const [status, setStatus] = useState(ticket.status)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [loadErr, setLoadErr] = useState('')
  const rec = useRecorder()
  const lastId = useRef(0)
  const bottom = useRef(null)

  const load = async () => {
    try {
      const { data } = await api.get(`/support/tickets/${ticket.id}/messages`, { params: { after: lastId.current } })
      setLoadErr('')
      const fresh = Array.isArray(data.messages) ? data.messages : []
      if (fresh.length) {
        setMsgs((cur) => {
          const have = new Set(cur.map((m) => m.id))
          const merged = [...cur, ...fresh.filter((m) => !have.has(m.id))]
          lastId.current = merged.reduce((mx, m) => Math.max(mx, Number(m.id) || 0), 0)
          return merged
        })
        // server එකේ ආපු මගේ messages වලට අදාළ temp ඉවත් කරනවා
        setTemps((cur) => cur.filter((t) => !fresh.some((m) => m.from === 'me' && (m.body || '') === t.body)))
      }
      setEvents(Array.isArray(data.events) ? data.events : [])
      if (data.status) { setStatus(data.status); onStatus?.(ticket.id, data.status) }
    } catch (e) {
      setLoadErr(e.response?.data?.message || 'Messages load wuna na.')
    }
  }

  useEffect(() => {
    lastId.current = 0
    setMsgs([]); setEvents([]); setTemps([])
    load()
    const t = setInterval(load, CHAT_POLL_MS)
    return () => clearInterval(t)
  }, [ticket.id]) // eslint-disable-line

  // messages + events time eken sort karala
  const items = [
    ...msgs.map((m) => ({ kind: 'msg', at: new Date(m.created_at).getTime(), m })),
    ...events.map((e, i) => ({ kind: 'ev', at: new Date(e.at).getTime(), e, i })),
  ].sort((a, b) => a.at - b.at)

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [items.length, temps.length])

  const closed = status === 'resolved'

  // Job එකට යවපු original message එක (server list එකේ නැත්නම් විතරක්)
  const showJob =
    (ticket.message || ticket.has_audio) &&
    !msgs.some((m) => m.from === 'me' && ticket.message && m.body === ticket.message)

  const send = async (ev) => {
    ev.preventDefault()
    if (busy || rec.recording || (!text.trim() && !rec.audio)) return

    const body = text.trim()
    const fd = new FormData()
    if (body) fd.append('message', body)
    if (rec.audio) fd.append('audio', rec.audio.blob, 'voice.webm')

    const tmp = { id: `tmp-${Date.now()}`, body, audio: !!rec.audio, created_at: new Date().toISOString() }
    setTemps((t) => [...t, tmp])
    setText('')
    setBusy(true); setErr('')

    try {
      const { data } = await api.post(`/support/tickets/${ticket.id}/messages`, fd)
      rec.reset()
      // Support site එක හදපු message එක ආපහු දුන්නා නම් වහාම පෙන්නනවා
      if (data && data.id !== undefined && (data.body !== undefined || data.audio_url !== undefined)) {
        setMsgs((cur) => (cur.some((m) => m.id === data.id) ? cur : [...cur, data]))
        setTemps((cur) => cur.filter((t) => t.id !== tmp.id))
        lastId.current = Math.max(lastId.current, Number(data.id) || 0)
      }
      await load()
    } catch (e) {
      setTemps((cur) => cur.filter((t) => t.id !== tmp.id))
      setText(body)
      setErr(e.response?.data?.message || 'Yawanna bari una.')
    }
    setBusy(false)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3">
        {loadErr && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-red-50 p-2 text-xs text-red-600">
            <span>{loadErr}</span>
            <button type="button" onClick={load} className="underline">Retry</button>
          </div>
        )}

        {/* Job request (මුලින්ම යැව්ව message එක) */}
        {showJob && (
          <div className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl bg-indigo-600 px-3 py-2 text-sm text-white">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-white/70">Job request</div>
              {ticket.message && <div className="whitespace-pre-wrap break-words">{ticket.message}</div>}
              {ticket.has_audio && (
                <div className="mt-1 flex items-center gap-1 text-xs text-white/80"><Mic size={12} /> Voice message yawwa</div>
              )}
              <div className="mt-1 text-[10px] text-white/70">
                {new Date(ticket.created_at).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
              </div>
            </div>
          </div>
        )}

        {items.length === 0 && temps.length === 0 && !showJob && !loadErr && (
          <div className="py-10 text-center text-sm text-slate-400">Thama messages na.</div>
        )}

        {items.map((it) => {
          if (it.kind === 'ev') {
            return (
              <div key={`e${it.i}`} className="flex justify-center">
                <span className="rounded-full bg-slate-200 px-3 py-1 text-[11px] text-slate-600">{it.e.text}</span>
              </div>
            )
          }
          const m = it.m
          const mine = m.from === 'me'
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-indigo-600 text-white' : 'bg-white text-slate-800 shadow-sm'}`}>
                {m.body && <div className="whitespace-pre-wrap break-words">{m.body}</div>}
                {m.audio_url && <audio src={m.audio_url} controls className="mt-1 h-9 w-56 max-w-full" />}
                <div className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-slate-400'}`}>
                  {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          )
        })}

        {/* යවමින් ඉන්න messages */}
        {temps.map((t) => (
          <div key={t.id} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl bg-indigo-600/60 px-3 py-2 text-sm text-white">
              {t.body && <div className="whitespace-pre-wrap break-words">{t.body}</div>}
              {t.audio && <div className="flex items-center gap-1 text-xs"><Mic size={12} /> Voice message</div>}
              <div className="mt-1 text-[10px] text-white/70">Sending...</div>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      {closed ? (
        <div className="border-t border-slate-200 bg-white p-3 text-center text-xs text-slate-500">
          Me job eka complete wela. Chat eka close.
        </div>
      ) : (
        <form onSubmit={send} className="space-y-2 border-t border-slate-200 bg-white p-3">
          <RecorderStatus rec={rec} />
          {err && <div className="text-xs text-red-500">{err}</div>}
          <div className="flex items-end gap-2">
            <MicButton rec={rec} />
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Message ekak liyanna..."
              className={inputCls(false) + ' max-h-24 min-h-[44px] flex-1 resize-none'} />
            <button disabled={busy || rec.recording}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50">
              <Send size={16} />
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

// ---------- main ----------
export default function SupportChat() {
  const branchId = useBranch((s) => s.branchId)

  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('new') // 'new' | 'jobs' | 'chat'
  const [jobs, setJobs] = useState([])
  const [chatJob, setChatJob] = useState(null)
  const [form, setForm] = useState({ message: '' })
  const [profile, setProfile] = useState(null)
  const [profileState, setProfileState] = useState('idle')
  const [profileMsg, setProfileMsg] = useState('')
  const [locationId, setLocationId] = useState('')
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(null)
  const [busy, setBusy] = useState(false)
  const rec = useRecorder()

  // feedback
  const [fb, setFb] = useState({ rating: 0, comment: '', fixed: true })
  const [fbErr, setFbErr] = useState('')
  const [fbBusy, setFbBusy] = useState(false)

  const pendingFeedback = jobs.find((j) => j.status === 'awaiting_feedback' && !j.rating)
  const selectedLoc = profile?.locations?.find((l) => String(l.id) === String(locationId))

  const loadJobs = () => api.get('/support/tickets').then(({ data }) => setJobs(Array.isArray(data) ? data : [])).catch(() => {})

  useEffect(() => {
    loadJobs()
    const t = setInterval(loadJobs, POLL_MS)
    return () => clearInterval(t)
  }, [])

  const loadProfile = () => {
    setProfileState('loading'); setProfileMsg('')
    api.get('/support/profile')
      .then(({ data }) => {
        if (!Array.isArray(data?.locations)) {
          setProfileMsg('Support profile API response eka wattai. routes/api.php eke parana /support/profile route eka (SupportController) thama thiyenawa.')
          setProfileState('error')
          return
        }
        setProfile(data)
        // default location = දැන් login වෙලා ඉන්න location එක
        setLocationId((prev) => prev
          || String(data.locations?.find((l) => l.id === branchId)?.id ?? data.locations?.[0]?.id ?? ''))
        setProfileState('ok')
      })
      .catch((e) => {
        setProfileMsg(e.response?.status === 404
          ? 'Settings → Company Profile eke company details add karala nehe.'
          : 'Company details load wuna na.')
        setProfileState('error')
      })
  }
  useEffect(() => { if (open) { loadProfile(); loadJobs() } }, [open]) // eslint-disable-line

  // feedback illuwama automatically open wela blocking overlay eka penwanawa
  useEffect(() => { if (pendingFeedback) setOpen(true) }, [pendingFeedback?.id]) // eslint-disable-line

  const onStatus = (id, status) =>
    setJobs((js) => js.map((j) => (j.id === id && j.status !== status ? { ...j, status } : j)))

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!profile) e.profile = 'Company details load wela nehe'
    if (!selectedLoc) e.location = 'Location ekak thora ganna'
    if (!form.message.trim() && !rec.audio) e.message = 'Message ekak liyanna, nathnam voice record karanna'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy || pendingFeedback || rec.recording || !validate()) return

    const fd = new FormData()
    fd.append('location_id', selectedLoc.id)
    if (form.message.trim()) fd.append('message', form.message.trim())
    if (rec.audio) fd.append('audio', rec.audio.blob, 'voice.webm')

    setBusy(true)
    try {
      const { data } = await api.post('/support/tickets', fd, { timeout: 60000 })
      setJobs((j) => [data, ...j])
      setForm({ message: '' }); rec.reset(); setErrors({})
      setSent(jobNo(data))
      setTimeout(() => setSent(null), 4000)
      setTab('jobs')
    } catch (e) {
      const ae = e.response?.data?.errors
      setErrors(ae
        ? Object.fromEntries(Object.entries(ae).map(([k, v]) => [k === 'audio' || k === 'message' ? 'message' : k, v[0]]))
        : { message: e.response?.data?.message || 'Yawanna bari una. Passe nawatha try karanna.' })
    }
    setBusy(false)
  }

  const submitFeedback = async (ev) => {
    ev.preventDefault()
    if (!fb.rating) return setFbErr('Rating ekak (stars) dene one')
    if (fb.comment.trim().length < 3) return setFbErr('Feedback comment ekak liyanna')

    setFbBusy(true)
    try {
      const { data } = await api.post(`/support/tickets/${pendingFeedback.id}/feedback`, {
        rating: fb.rating, comment: fb.comment.trim(), issue_fixed: fb.fixed,
      })
      setJobs((js) => js.map((j) => (j.id === data.id ? data : j)))
      setFb({ rating: 0, comment: '', fixed: true }); setFbErr('')
    } catch (e) {
      setFbErr(e.response?.data?.message || 'Feedback eka save wune na.')
    }
    setFbBusy(false)
  }

  const openChat = (j) => { setChatJob(j); setTab('chat') }
  const badgeText = (j) => STATUS_LABEL[j.status] || j.status
  const locOf = (j) => profile?.locations?.find((l) => l.id === j.location_id)

  return (
    <>
      {/* side tab */}
      <button
        onClick={() => { if (!pendingFeedback) setOpen((o) => !o) }}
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

      {/* panel */}
      <div
        className={`fixed right-0 top-1/2 z-[70] flex h-[560px] max-h-[calc(100vh-4rem)] w-[370px] max-w-[calc(100vw-3rem)] -translate-y-1/2 flex-col overflow-hidden rounded-l-2xl border border-r-0 border-slate-200 bg-white shadow-2xl transition-[transform,visibility] duration-300 ${open ? 'visible translate-x-0' : 'invisible translate-x-full'}`}
      >
        {/* header */}
        <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20"><Headphones size={18} /></div>
          <div className="flex-1">
            <div className="text-sm font-semibold">DK Solution Support</div>
            <div className="text-xs text-white/80">Apita message ekak / voice ekak yawanna</div>
          </div>
          {!pendingFeedback && (
            <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-white/20"><X size={18} /></button>
          )}
        </div>

        {/* tabs */}
        <div className="flex border-b border-slate-200 text-sm">
          {[['new', 'New request'], ['jobs', `My requests (${jobs.length})`]].map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex-1 py-2.5 font-medium transition ${(tab === k || (k === 'jobs' && tab === 'chat')) ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {/* ---------- blocking feedback overlay ---------- */}
          {pendingFeedback && (
            <div className="absolute inset-0 z-10 flex flex-col justify-center bg-white/95 p-4 backdrop-blur-sm">
              <form onSubmit={submitFeedback} className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
                <div className="text-sm font-semibold text-indigo-900">
                  {jobNo(pendingFeedback)} ekata feedback ekak denna <span className="text-red-500">*</span>
                </div>
                <div className="text-xs text-slate-600">Feedback ekak dunnama witharai support team ekata job eka complete karanna puluwan.</div>

                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setFb((f) => ({ ...f, rating: n }))}>
                      <Star size={28} className={n <= fb.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                    </button>
                  ))}
                </div>

                <div>
                  <div className="mb-1 text-xs font-medium text-slate-700">Issue eka fix una da?</div>
                  <div className="flex gap-2">
                    {[[true, 'Yes'], [false, 'No']].map(([v, label]) => (
                      <button type="button" key={label} onClick={() => setFb((f) => ({ ...f, fixed: v }))}
                        className={`flex-1 rounded-lg border py-1.5 text-sm font-medium ${fb.fixed === v ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-600'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea value={fb.comment} onChange={(e) => setFb((f) => ({ ...f, comment: e.target.value }))}
                  rows={3} placeholder="Service eka kohomada?" className={inputCls(false) + ' resize-none bg-white'} />
                {fbErr && <div className="text-xs text-red-500">{fbErr}</div>}
                <button disabled={fbBusy} className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
                  {fbBusy ? 'Saving...' : 'Submit feedback'}
                </button>
              </form>
            </div>
          )}

          {/* ---------- NEW REQUEST ---------- */}
          {tab === 'new' && (
            <form onSubmit={submit} className="flex h-full flex-col">
              <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {profileState === 'loading' && !profile && (
                    <div className="animate-pulse text-xs text-slate-400">Company details load wenawa...</div>
                  )}
                  {profileState === 'error' && (
                    <div className="flex items-center justify-between gap-2 text-xs text-red-500">
                      <span>{profileMsg}</span>
                      <button type="button" onClick={loadProfile} className="underline">Retry</button>
                    </div>
                  )}
                  {profile && (
                    <div className="space-y-2 text-sm text-slate-700">
                      <div className="flex items-center gap-2"><Building2 size={14} className="text-slate-400" /><span className="font-medium">{profile.company}</span></div>
                      <div className="flex items-center gap-2"><Phone size={14} className="text-slate-400" />{profile.contact}</div>
                      <div>
                        <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-600"><MapPin size={13} /> Location</div>
                        {(profile.locations ?? []).length === 0 ? (
                          <div className="text-xs text-red-500">Oyata location ekak assign karala nehe. Warehouses → Locations eken add karanna.</div>
                        ) : (
                          <>
                            <select value={locationId} onChange={(e) => setLocationId(e.target.value)} className={inputCls(errors.location)}>
                              {(profile.locations ?? []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                            </select>
                            <div className="mt-1 text-xs text-slate-500">{selectedLoc?.address}</div>
                          </>
                        )}
                        {errors.location && <span className="text-xs text-red-500">{errors.location}</span>}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex min-h-[170px] flex-1 flex-col">
                  <span className="mb-1 block text-xs font-medium text-slate-600">Message or Voice</span>
                  <textarea value={form.message} onChange={set('message')} placeholder="Oyage awula meke liyanna..."
                    className={inputCls(errors.message) + ' min-h-[140px] flex-1 resize-none'} />
                  {errors.message && <span className="mt-1 text-xs text-red-500">{errors.message}</span>}
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 bg-white p-3">
                <RecorderStatus rec={rec} />
                <div className="flex items-center gap-2">
                  <MicButton rec={rec} />
                  <button type="submit" disabled={busy || !!pendingFeedback || rec.recording || profileState !== 'ok' || !selectedLoc}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                    <Send size={16} /> {busy ? 'Sending...' : 'Send to Support'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ---------- MY REQUESTS ---------- */}
          {tab === 'jobs' && (
            <div className="h-full space-y-3 overflow-y-auto p-4">
              {sent && (
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                  <CheckCircle2 size={16} /> <b>{sent}</b> yawwa. Support team eka reply karanawa.
                </div>
              )}

              {jobs.length === 0 && <div className="py-12 text-center text-sm text-slate-400">Thama request ekak nehe.</div>}

              {jobs.map((j) => {
                const loc = locOf(j)
                return (
                  <div key={j.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">{jobNo(j)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[j.status] || BADGE.open}`}>{badgeText(j)}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{[profile?.company, loc?.name, profile?.contact].filter(Boolean).join(' · ')}</div>
                    {j.message && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-700">{j.message}</p>}
                    {j.has_audio && <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Mic size={13} /> Voice message yawwa</div>}
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1"><Clock size={12} /> {new Date(j.created_at).toLocaleString()}</span>
                      <button onClick={() => openChat(j)} className="flex items-center gap-1 font-medium text-indigo-600 hover:underline">
                        <MessageCircle size={13} /> Chat
                      </button>
                    </div>

                    {j.rating && (
                      <div className="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">
                        <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} size={13} className={n <= j.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                        ))}</div>
                        {j.feedback && <div className="mt-1">{j.feedback}</div>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* ---------- CHAT ---------- */}
          {tab === 'chat' && chatJob && (
            <div className="flex h-full flex-col">
              <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2 text-sm">
                <button onClick={() => setTab('jobs')} className="rounded p-1 text-slate-500 hover:bg-slate-100"><ChevronLeft size={18} /></button>
                <b className="text-slate-800">{jobNo(chatJob)}</b>
                <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[jobs.find((j) => j.id === chatJob.id)?.status] || BADGE.open}`}>
                  {STATUS_LABEL[jobs.find((j) => j.id === chatJob.id)?.status] || ''}
                </span>
              </div>
              <div className="min-h-0 flex-1">
                <ChatThread key={chatJob.id} ticket={chatJob} onStatus={onStatus} />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}