import { useCallback, useEffect, useState } from 'react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const today = () => new Date().toLocaleDateString('en-CA')
const STATUS = [
  ['present', 'Present'], ['half_day', 'Half day'], ['absent', 'Absent'],
  ['paid_leave', 'Paid leave'], ['no_pay_leave', 'No-pay leave'], ['holiday', 'Holiday / off'],
]
const TONE = {
  present: 'bg-green-50', half_day: 'bg-amber-50', absent: 'bg-red-50',
  paid_leave: 'bg-sky-50', no_pay_leave: 'bg-orange-50', holiday: 'bg-slate-100',
}

function Daily() {
  const can = useAuth((s) => s.can)
  const canMark = can('hr.attendance.mark')

  const [date, setDate] = useState(today())
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = useCallback(() => api.get('/hr/attendance', { params: { date } }).then((r) => {
    setRows(r.data.rows.map((x) => ({
      employee_id: x.employee_id, code: x.code, name: x.name, designation: x.designation,
      status: x.record?.status || '', in_time: x.record?.in_time || '', out_time: x.record?.out_time || '',
      ot_hours: x.record?.ot_hours || '', notes: x.record?.notes || '', marked: !!x.record,
    })))
    setErr(''); setMsg('')
  }).catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [date])
  useEffect(() => { load() }, [load])

  const setRow = (id, patch) => setRows((rs) => rs.map((r) => (r.employee_id === id ? { ...r, ...patch } : r)))

  async function save() {
    const payload = rows.filter((r) => r.status).map((r) => ({
      employee_id: r.employee_id, status: r.status, in_time: r.in_time || null, out_time: r.out_time || null,
      ot_hours: r.ot_hours === '' ? 0 : Number(r.ot_hours), notes: r.notes || null,
    }))
    if (!payload.length) return setErr('Status එකක්වත් mark කරලා නැහැ.')
    setBusy(true); setErr(''); setMsg('')
    try {
      await api.post('/hr/attendance', { date, rows: payload })
      setMsg(`${payload.length} දෙනෙකුගේ attendance save වුණා.`)
      load()
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Save වුණේ නැහැ.')
    } finally { setBusy(false) }
  }

  const markedCount = rows.filter((r) => r.status).length

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap text-sm">
        <label className="flex items-center gap-2">Date <input type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} className="border rounded-lg p-2" /></label>
        <div className="text-slate-500">{markedCount} / {rows.length} mark කරලා</div>
        {canMark && (
          <>
            <button onClick={() => setRows((rs) => rs.map((r) => (r.status ? r : { ...r, status: 'present' })))}
              className="ml-auto border rounded-xl px-4 py-2 font-semibold text-slate-700">Mark all present</button>
            <button onClick={save} disabled={busy}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-2 font-semibold">{busy ? 'Saving...' : 'Save'}</button>
          </>
        )}
      </div>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}
      {msg && <div className="bg-green-50 text-green-700 text-sm rounded-xl p-3">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Employee', 'Status', 'In', 'Out', 'OT hours', 'Notes'].map((h) => <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-slate-400">මේ දවසට Staff නැහැ.</td></tr>}
            {rows.map((r) => (
              <tr key={r.employee_id} className={`border-t ${TONE[r.status] || ''}`}>
                <td className="p-3"><div className="font-medium">{r.name}</div><div className="text-xs text-slate-500">{r.code} · {r.designation}</div></td>
                <td className="p-3">
                  <select disabled={!canMark} value={r.status} onChange={(e) => setRow(r.employee_id, { status: e.target.value })} className="border rounded-lg p-2 bg-white">
                    <option value="">-</option>{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </td>
                <td className="p-3"><input disabled={!canMark} type="time" value={r.in_time} onChange={(e) => setRow(r.employee_id, { in_time: e.target.value })} className="border rounded-lg p-2 bg-white" /></td>
                <td className="p-3"><input disabled={!canMark} type="time" value={r.out_time} onChange={(e) => setRow(r.employee_id, { out_time: e.target.value })} className="border rounded-lg p-2 bg-white" /></td>
                <td className="p-3"><input disabled={!canMark} type="number" step="0.5" min="0" max="24" value={r.ot_hours} onChange={(e) => setRow(r.employee_id, { ot_hours: e.target.value })} className="w-20 border rounded-lg p-2 bg-white" /></td>
                <td className="p-3"><input disabled={!canMark} value={r.notes} onChange={(e) => setRow(r.employee_id, { notes: e.target.value })} className="w-full border rounded-lg p-2 bg-white" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Summary() {
  const [month, setMonth] = useState(today().slice(0, 7))
  const [rows, setRows] = useState([])
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/hr/attendance/summary', { params: { month } })
      .then((r) => { setRows(r.data.rows); setErr('') })
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  }, [month])

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">Month <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="border rounded-lg p-2" /></label>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}
      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Employee', 'Present', 'Half day', 'Absent', 'Paid leave', 'No-pay leave', 'Holiday', 'Marked days', 'OT hrs', 'No-pay days'].map((h) => <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={10} className="p-10 text-center text-slate-400">Staff නැහැ.</td></tr>}
            {rows.map((r) => (
              <tr key={r.employee_id} className="border-t">
                <td className="p-3"><div className="font-medium">{r.name}</div><div className="text-xs text-slate-500">{r.code}</div></td>
                <td className="p-3">{r.present}</td><td className="p-3">{r.half_day}</td>
                <td className={`p-3 ${r.absent ? 'text-red-600 font-medium' : ''}`}>{r.absent}</td>
                <td className="p-3">{r.paid_leave}</td><td className="p-3">{r.no_pay_leave}</td><td className="p-3">{r.holiday}</td>
                <td className="p-3">{r.marked}</td><td className="p-3">{r.ot_hours}</td>
                <td className={`p-3 font-semibold ${r.no_pay_days > 0 ? 'text-red-600' : ''}`}>{r.no_pay_days}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-slate-500">No-pay days = Absent + No-pay leave + ½ × Half day. Payroll එකේ මේවා ඉබේම යනවා.</div>
    </div>
  )
}

export default function Attendance() {
  const [tab, setTab] = useState('daily')
  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Attendance</h1>
        <p className="text-sm text-slate-500">Mark නොකරපු දවස් payroll එකේ no-pay එකට ගන්නේ නැහැ. Absent / No-pay leave / Half day විතරයි.</p>
      </div>
      <div className="flex border-b text-sm">
        {[['daily', 'Daily sheet'], ['summary', 'Monthly summary']].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-5 py-2.5 font-medium ${tab === k ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>{l}</button>
        ))}
      </div>
      {tab === 'daily' ? <Daily /> : <Summary />}
    </div>
  )
}