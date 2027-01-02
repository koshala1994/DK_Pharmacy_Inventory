import { useCallback, useEffect, useState } from 'react'
import { X, Pencil, Printer, Trash2, Eye } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { payslipDoc, payrollSheetDoc } from '../../lib/printDocs'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')
const TONE = { draft: 'bg-amber-100 text-amber-800', finalized: 'bg-sky-100 text-sky-700', paid: 'bg-green-100 text-green-700' }

function RunModal({ id, onClose, onChanged }) {
  const can = useAuth((s) => s.can)
  const prepare = can('hr.payroll.prepare')
  const payPerm = can('hr.payroll.pay')

  const [run, setRun] = useState(null)
  const [accounts, setAccounts] = useState([])
  const [edit, setEdit] = useState(null)        // line edit
  const [dialog, setDialog] = useState(null)    // 'pay' | 'remit'
  const [form, setForm] = useState({})
  const [doc, setDoc] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => api.get(`/hr/payroll/${id}`).then((r) => setRun(r.data))
    .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [id])
  useEffect(() => {
    load()
    api.get('/accounts').then((r) => setAccounts(r.data.accounts.filter((a) => a.is_active))).catch(() => {})
  }, [load])

  async function call(fn) {
    setErr(''); setBusy(true)
    try { const r = await fn(); if (r?.data?.lines) setRun(r.data); onChanged(); setEdit(null); setDialog(null) }
    catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Error')
    } finally { setBusy(false) }
  }

  if (!run) return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 text-slate-500">{err || 'Loading...'} <button onClick={onClose} className="ml-4 underline">Close</button></div>
    </div>
  )

  const st = run.status
  const input = 'w-full border rounded-lg p-2 mt-1'
  const remitAmt = Number(run.epf_employee_total) + Number(run.epf_employer_total) + Number(run.etf_total)

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <h3 className="font-bold text-lg">Payroll {run.month}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${TONE[st]}`}>{st}</span>
            <span className="font-mono text-sm text-slate-500">{run.run_no}</span>
          </div>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="p-4 space-y-4 text-sm">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[['Gross', run.gross_total], ['EPF 8% (employee)', run.epf_employee_total], ['Advances recovered', run.advance_total],
              ['Net pay', run.net_total], ['Employer EPF 12% + ETF 3%', Number(run.epf_employer_total) + Number(run.etf_total)]].map(([l, v]) => (
              <div key={l} className="border rounded-xl p-3"><div className="text-xs text-slate-500">{l}</div><div className="text-lg font-bold">{money(v)}</div></div>
            ))}
          </div>

          {st === 'draft' && (
            <div className="bg-amber-50 text-amber-800 rounded-lg p-2 text-xs">
              Draft: line එකක් edit කරන්න (no-pay days, OT, extra allowance, other deductions). Finalize කළාම advance installments අඩු වෙනවා, ඊට පස්සේ edit කරන්න බැහැ.
            </div>
          )}

          <div className="border rounded-xl overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>{['Employee', 'Basic', 'Allow.', 'OT', 'Extra', 'No-pay', 'Gross', 'EPF 8%', 'Advance', 'Other', 'Net', ''].map((h) => <th key={h} className="text-left p-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {run.lines.map((l) => (
                  <tr key={l.id} className="border-t">
                    <td className="p-2.5"><div className="font-medium">{l.emp_name}</div><div className="text-xs text-slate-500">{l.emp_code}</div></td>
                    <td className="p-2.5">{money(l.basic)}</td>
                    <td className="p-2.5">{money(l.allowance)}</td>
                    <td className="p-2.5">{money(l.ot_amount)}<div className="text-xs text-slate-400">{Number(l.ot_hours)} h</div></td>
                    <td className="p-2.5">{money(l.extra_allowance)}</td>
                    <td className={`p-2.5 ${Number(l.no_pay_days) ? 'text-red-600' : ''}`}>{money(l.no_pay_deduction)}<div className="text-xs text-slate-400">{Number(l.no_pay_days)} d</div></td>
                    <td className="p-2.5 font-medium">{money(l.gross)}</td>
                    <td className="p-2.5">{money(l.epf_employee)}</td>
                    <td className="p-2.5">{money(l.advance_deduction)}</td>
                    <td className="p-2.5">{money(l.other_deductions)}</td>
                    <td className="p-2.5 font-bold">{money(l.net)}</td>
                    <td className="p-2.5 whitespace-nowrap">
                      {st === 'draft' && prepare && (
                        <button onClick={() => { setErr(''); setEdit({ ...l, no_pay_days: Number(l.no_pay_days), ot_hours: Number(l.ot_hours), extra_allowance: Number(l.extra_allowance), other_deductions: Number(l.other_deductions), notes: l.notes || '' }) }}
                          className="text-blue-600 mr-2"><Pencil size={15} /></button>
                      )}
                      <button onClick={() => setDoc(payslipDoc(l, run))} className="text-slate-600" title="Payslip"><Printer size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(run.paid_at || run.remitted_at) && (
            <div className="grid md:grid-cols-2 gap-3 text-xs text-slate-600">
              {run.paid_at && <div className="border rounded-lg p-2">Salaries paid: {run.pay_date} · {run.pay_account?.name} · {money(run.net_total)}</div>}
              {run.remitted_at && <div className="border rounded-lg p-2">EPF/ETF remitted: {run.remit_account?.name} · {money(run.remit_amount)}</div>}
            </div>
          )}

          {err && !edit && !dialog && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}

          <div className="flex flex-wrap gap-2 border-t pt-3">
            <button onClick={() => setDoc(payrollSheetDoc(run))} className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700"><Printer size={16} /> Payroll sheet</button>
            {st === 'draft' && prepare && (
              <>
                <button disabled={busy} onClick={() => confirm('Finalize කරන්නද? Advance installments අඩු වෙනවා, ඊට පස්සේ edit කරන්න බැහැ.') && call(() => api.post(`/hr/payroll/${id}/finalize`))}
                  className="bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-2 font-semibold">Finalize</button>
                <button disabled={busy} onClick={() => confirm('Draft payroll එක delete කරන්නද?') && call(async () => { await api.delete(`/hr/payroll/${id}`); onClose() })}
                  className="flex items-center gap-2 border border-red-300 text-red-600 rounded-xl px-4 py-2 font-semibold"><Trash2 size={16} /> Delete draft</button>
              </>
            )}
            {st === 'finalized' && payPerm && (
              <button onClick={() => { setErr(''); setForm({ account_id: '', date: today() }); setDialog('pay') }}
                className="bg-green-600 hover:bg-green-700 text-white rounded-xl px-5 py-2 font-semibold">Pay salaries ({money(run.net_total)})</button>
            )}
            {['finalized', 'paid'].includes(st) && !run.remitted_at && payPerm && remitAmt > 0 && (
              <button onClick={() => { setErr(''); setForm({ account_id: '', date: today() }); setDialog('remit') }}
                className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl px-5 py-2 font-semibold">Remit EPF / ETF ({money(remitAmt)})</button>
            )}
          </div>
        </div>
      </div>

      {/* Line edit */}
      {edit && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <form onSubmit={(e) => { e.preventDefault(); call(() => api.put(`/hr/payroll/${id}/lines/${edit.id}`, {
            no_pay_days: Number(edit.no_pay_days), ot_hours: Number(edit.ot_hours),
            extra_allowance: Number(edit.extra_allowance), other_deductions: Number(edit.other_deductions), notes: edit.notes || null,
          })) }} className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b"><h3 className="font-bold">{edit.emp_name}</h3>
              <button type="button" onClick={() => setEdit(null)}><X /></button></div>
            <div className="p-4 grid grid-cols-2 gap-3 text-sm">
              <label className="block">No-pay days<input type="number" step="0.5" min="0" max="31" className={input} value={edit.no_pay_days} onChange={(e) => setEdit({ ...edit, no_pay_days: e.target.value })} /></label>
              <label className="block">OT hours<input type="number" step="0.5" min="0" className={input} value={edit.ot_hours} onChange={(e) => setEdit({ ...edit, ot_hours: e.target.value })} /></label>
              <label className="block">Other additions (Rs.)<input type="number" step="0.01" min="0" className={input} value={edit.extra_allowance} onChange={(e) => setEdit({ ...edit, extra_allowance: e.target.value })} /></label>
              <label className="block">Other deductions (Rs.)<input type="number" step="0.01" min="0" className={input} value={edit.other_deductions} onChange={(e) => setEdit({ ...edit, other_deductions: e.target.value })} /></label>
              <label className="block col-span-2">Notes<input className={input} value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></label>
              {err && <div className="col-span-2 bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setEdit(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Pay / Remit */}
      {dialog && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <form onSubmit={(e) => { e.preventDefault(); call(() => api.post(`/hr/payroll/${id}/${dialog}`,
            dialog === 'pay' ? { account_id: form.account_id, pay_date: form.date } : { account_id: form.account_id, remit_date: form.date })) }}
            className="bg-white rounded-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold">{dialog === 'pay' ? `Pay salaries ${money(run.net_total)}` : `Remit EPF / ETF ${money(remitAmt)}`}</h3>
              <button type="button" onClick={() => setDialog(null)}><X /></button></div>
            <div className="p-4 space-y-3 text-sm">
              <label className="block">Account *
                <select className={input} value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                  <option value="">-</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>)}
                </select></label>
              <label className="block">Date<input type="date" max={today()} className={input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setDialog(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy || !form.account_id} className="bg-green-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Confirm</button>
            </div>
          </form>
        </div>
      )}

      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}

export default function Payroll() {
  const can = useAuth((s) => s.can)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [page, setPage] = useState(1)
  const [month, setMonth] = useState(today().slice(0, 7))
  const [open, setOpen] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => api.get('/hr/payroll', { params: { page } })
    .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }) })
    .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [page])
  useEffect(() => { load() }, [load])

  async function generate() {
    setErr(''); setBusy(true)
    try { const { data } = await api.post('/hr/payroll/generate', { month }); load(); setOpen(data.id) }
    catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Generate කරන්න බැරි වුණා.')
    } finally { setBusy(false) }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Payroll</h1>
          <p className="text-sm text-slate-500">Generate → Finalize → Pay → Remit EPF/ETF. Attendance, advances ඉබේම ගණන් වෙනවා.</p>
        </div>
        {can('hr.payroll.prepare') && (
          <div className="flex items-center gap-2">
            <input type="month" max={today().slice(0, 7)} value={month} onChange={(e) => setMonth(e.target.value)} className="border rounded-xl px-3 py-2 text-sm" />
            <button disabled={busy} onClick={generate} className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-2 font-semibold">
              {busy ? 'Generating...' : 'Generate payroll'}</button>
          </div>
        )}
      </div>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['Month', 'Run', 'Staff', 'Gross', 'Net pay', 'EPF/ETF total', 'Status', 'EPF/ETF', ''].map((h) => <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-slate-400">Payroll runs නැහැ.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t hover:bg-slate-50 cursor-pointer" onClick={() => setOpen(r.id)}>
                <td className="p-3 font-semibold text-blue-700">{r.month}</td>
                <td className="p-3 font-mono text-xs">{r.run_no}</td>
                <td className="p-3">{r.lines_count}</td>
                <td className="p-3">{money(r.gross_total)}</td>
                <td className="p-3 font-semibold">{money(r.net_total)}</td>
                <td className="p-3">{money(Number(r.epf_employee_total) + Number(r.epf_employer_total) + Number(r.etf_total))}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${TONE[r.status]}`}>{r.status}</span></td>
                <td className="p-3">{r.remitted_at ? <span className="text-green-700 text-xs">Remitted</span> : <span className="text-slate-400 text-xs">-</span>}</td>
                <td className="p-3"><Eye size={16} className="text-blue-600" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-3 text-sm">
        <span className="text-slate-500">Page {meta.current_page} of {meta.last_page}</span>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border rounded-lg px-3 py-1 disabled:opacity-40">Prev</button>
        <button disabled={page >= meta.last_page} onClick={() => setPage(page + 1)} className="border rounded-lg px-3 py-1 disabled:opacity-40">Next</button>
      </div>

      {open && <RunModal id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  )
}