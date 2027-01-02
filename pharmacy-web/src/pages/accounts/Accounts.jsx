import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, BookOpen, ArrowLeftRight, X, Landmark, Wallet, ChevronLeft, ChevronRight, PlusCircle } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

const TYPE = {
  opening: 'Opening balance', deposit: 'Deposit', withdrawal: 'Withdrawal', adjustment: 'Adjustment',
  transfer_in: 'Transfer in', transfer_out: 'Transfer out', supplier_payment: 'Supplier payment',
  expense: 'Expense', expense_reversal: 'Expense reversed', dayend_cash: 'Day end (cash)',
  dayend_bank: 'Day end (card / bank)', cash_variance: 'Cash over / short',
  staff_advance: 'Staff advance', staff_advance_reversal: 'Staff advance reversed',
  payroll: 'Payroll (salaries)', epf_etf: 'EPF / ETF remittance',
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl w-full ${wide ? 'max-w-4xl' : 'max-w-md'} max-h-[92vh] overflow-y-auto`}>
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <h3 className="font-bold text-lg">{title}</h3>
          <button type="button" onClick={onClose}><X /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Ledger({ account, onClose }) {
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1 })
  const [page, setPage] = useState(1)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  useEffect(() => {
    api.get(`/accounts/${account.id}/ledger`, { params: { page, from: from || undefined, to: to || undefined } })
      .then((r) => { setRows(r.data.data); setMeta({ current_page: r.data.current_page, last_page: r.data.last_page }) })
      .catch(() => {})
  }, [account.id, page, from, to])

  return (
    <Modal title={`${account.name} · Ledger`} onClose={onClose} wide>
      <div className="p-4 space-y-3 text-sm">
        <div className="flex gap-3 flex-wrap items-center">
          <label className="flex items-center gap-2">From <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1) }} className="border rounded-lg p-2" /></label>
          <label className="flex items-center gap-2">To <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1) }} className="border rounded-lg p-2" /></label>
          <div className="ml-auto">Balance: <b>{money(account.balance)}</b></div>
        </div>
        <div className="border rounded-xl overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Date', 'Type', 'Ref', 'Notes', 'By', 'Amount', 'Balance'].map((h) => <th key={h} className="text-left p-2.5 font-semibold whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-400">Transactions නැහැ.</td></tr>}
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-2.5 whitespace-nowrap">{r.txn_date}</td>
                  <td className="p-2.5">{TYPE[r.type] || r.type}</td>
                  <td className="p-2.5 font-mono text-xs">{r.ref_no || '-'}</td>
                  <td className="p-2.5 text-slate-500">{r.notes || ''}</td>
                  <td className="p-2.5">{r.user?.name || '-'}</td>
                  <td className={`p-2.5 font-medium whitespace-nowrap ${Number(r.amount) < 0 ? 'text-red-600' : 'text-green-700'}`}>
                    {Number(r.amount) > 0 ? '+ ' : '− '}{money(Math.abs(r.amount))}
                  </td>
                  <td className="p-2.5 font-semibold whitespace-nowrap">{money(r.balance_after)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-3">
          <span className="text-slate-500">Page {meta.current_page} of {meta.last_page}</span>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronLeft size={16} /></button>
          <button disabled={page >= meta.last_page} onClick={() => setPage(page + 1)} className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronRight size={16} /></button>
        </div>
      </div>
    </Modal>
  )
}

export default function Accounts() {
  const can = useAuth((s) => s.can)
  const manage = can('accounts.account.manage')

  const [data, setData] = useState({ accounts: [], totals: { cash: 0, bank: 0 } })
  const [form, setForm] = useState(null)       // account form
  const [entry, setEntry] = useState(null)     // { account, type, amount, date, notes }
  const [xfer, setXfer] = useState(null)
  const [ledger, setLedger] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() =>
    api.get('/accounts').then((r) => setData(r.data))
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.')), [])
  useEffect(() => { load() }, [load])

  async function post(fn, close) {
    setErr(''); setBusy(true)
    try { await fn(); close(); load() }
    catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Error')
    } finally { setBusy(false) }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'
  const active = data.accounts.filter((a) => a.is_active)

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Cash & Bank Accounts</h1>
          <p className="text-sm text-slate-500">POS sales account එකට යන්නේ <b>Day End</b> close කරද්දී.</p>
        </div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Cash: <b>{money(data.totals.cash)}</b></div>
        <div className="bg-white border rounded-xl px-4 py-2 text-sm">Bank: <b>{money(data.totals.bank)}</b></div>
        {manage && (
          <>
            <button onClick={() => { setErr(''); setXfer({ from_account_id: '', to_account_id: '', amount: '', date: today(), notes: '' }) }}
              className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700"><ArrowLeftRight size={16} /> Transfer</button>
            <button onClick={() => { setErr(''); setForm({ name: '', type: 'cash', company_wide: false, bank_name: '', account_no: '', opening_balance: '' }) }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-2 font-semibold"><Plus size={18} /> New Account</button>
          </>
        )}
      </div>
      {err && !form && !entry && !xfer && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {data.accounts.length === 0 && <div className="text-slate-400 p-10">Accounts නැහැ. "New Account" එකෙන් Cash account එකක් හදන්න.</div>}
        {data.accounts.map((a) => (
          <div key={a.id} className={`bg-white border rounded-2xl p-4 ${a.is_active ? '' : 'opacity-60'}`}>
            <div className="flex items-start gap-3">
              <div className={`rounded-xl p-2 ${a.type === 'cash' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                {a.type === 'cash' ? <Wallet size={20} /> : <Landmark size={20} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{a.name}</div>
                <div className="text-xs text-slate-500">
                  {a.type === 'cash' ? 'Cash' : `Bank${a.bank_name ? ` · ${a.bank_name}` : ''}${a.account_no ? ` · ${a.account_no}` : ''}`}
                  {' · '}{a.branch ? a.branch.name : 'Company wide'}{!a.is_active && ' · Inactive'}
                </div>
              </div>
            </div>
            <div className={`text-2xl font-bold mt-3 ${Number(a.balance) < 0 ? 'text-red-600' : ''}`}>{money(a.balance)}</div>
            <div className="flex gap-2 mt-3 text-sm">
              <button onClick={() => setLedger(a)} className="flex items-center gap-1.5 border rounded-lg px-3 py-1.5"><BookOpen size={14} /> Ledger</button>
              {manage && a.is_active && (
                <button onClick={() => { setErr(''); setEntry({ account: a, type: 'deposit', amount: '', date: today(), notes: '' }) }}
                  className="flex items-center gap-1.5 border rounded-lg px-3 py-1.5"><PlusCircle size={14} /> Entry</button>
              )}
              {manage && (
                <button onClick={() => { setErr(''); setForm({ ...a, bank_name: a.bank_name || '', account_no: a.account_no || '' }) }}
                  className="ml-auto text-blue-600"><Pencil size={16} /></button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Account form */}
      {form && (
        <Modal title={form.id ? 'Edit Account' : 'New Account'} onClose={() => setForm(null)}>
          <form onSubmit={(e) => {
            e.preventDefault()
            post(() => (form.id ? api.put(`/accounts/${form.id}`, form) : api.post('/accounts', {
              ...form, opening_balance: form.opening_balance === '' ? 0 : Number(form.opening_balance),
            })), () => setForm(null))
          }}>
            <div className="p-4 space-y-3 text-sm">
              <label className="block">Name *
                <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
              </label>
              {!form.id && (
                <div className="flex gap-4">
                  {[['cash', 'Cash (මේ location එකට)'], ['bank', 'Bank']].map(([v, l]) => (
                    <label key={v} className="flex items-center gap-2">
                      <input type="radio" checked={form.type === v} onChange={() => setForm({ ...form, type: v })} /> {l}
                    </label>
                  ))}
                </div>
              )}
              {form.type === 'bank' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">Bank name
                      <input className={input} value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} /></label>
                    <label className="block">Account no
                      <input className={input} value={form.account_no} onChange={(e) => setForm({ ...form, account_no: e.target.value })} /></label>
                  </div>
                  {!form.id && (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={form.company_wide} onChange={(e) => setForm({ ...form, company_wide: e.target.checked })} />
                      සමාගම පුරා (හැම location එකකටම පෙනෙනවා)
                    </label>
                  )}
                </>
              )}
              {!form.id && (
                <label className="block">Opening balance (Rs.)
                  <input type="number" step="0.01" className={input} value={form.opening_balance}
                         onChange={(e) => setForm({ ...form, opening_balance: e.target.value })} placeholder="0.00" />
                  <span className="text-xs text-slate-500">Cash account එකට, Day End පටන් ගන්න කලින් තියෙන cash එක දාන්න.</span>
                </label>
              )}
              {form.id && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active
                </label>
              )}
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setForm(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Deposit / Withdrawal / Adjustment */}
      {entry && (
        <Modal title={`New entry · ${entry.account.name}`} onClose={() => setEntry(null)}>
          <form onSubmit={(e) => {
            e.preventDefault()
            post(() => api.post(`/accounts/${entry.account.id}/entry`, {
              type: entry.type, amount: Number(entry.amount), date: entry.date, notes: entry.notes,
            }), () => setEntry(null))
          }}>
            <div className="p-4 space-y-3 text-sm">
              <div className="flex gap-1">
                {[['deposit', 'Deposit (+)'], ['withdrawal', 'Withdrawal (−)'], ['adjustment', 'Adjustment (±)']].map(([k, l]) => (
                  <button type="button" key={k} onClick={() => setEntry({ ...entry, type: k })}
                    className={`flex-1 py-2 rounded-lg border ${entry.type === k ? 'bg-blue-600 border-blue-600 text-white font-semibold' : 'text-slate-600'}`}>{l}</button>
                ))}
              </div>
              <label className="block">Amount (Rs.) {entry.type === 'adjustment' && <span className="text-xs text-slate-500">(+ වැඩි කරනවා, − අඩු කරනවා)</span>}
                <input type="number" step="0.01" className={input} value={entry.amount} autoFocus
                       onChange={(e) => setEntry({ ...entry, amount: e.target.value })} />
              </label>
              <label className="block">Date
                <input type="date" max={today()} className={input} value={entry.date} onChange={(e) => setEntry({ ...entry, date: e.target.value })} /></label>
              <label className="block">Notes * (හේතුව)
                <input className={input} value={entry.notes} onChange={(e) => setEntry({ ...entry, notes: e.target.value })}
                       placeholder="e.g. Cash GRN paid from drawer, owner capital..." /></label>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setEntry(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Save</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Transfer */}
      {xfer && (
        <Modal title="Transfer between accounts" onClose={() => setXfer(null)}>
          <form onSubmit={(e) => {
            e.preventDefault()
            post(() => api.post('/accounts/transfer', { ...xfer, amount: Number(xfer.amount) }), () => setXfer(null))
          }}>
            <div className="p-4 space-y-3 text-sm">
              {['from_account_id', 'to_account_id'].map((k) => (
                <label key={k} className="block">{k === 'from_account_id' ? 'From' : 'To'}
                  <select className={input} value={xfer[k]} onChange={(e) => setXfer({ ...xfer, [k]: e.target.value })}>
                    <option value="">-</option>
                    {active.map((a) => <option key={a.id} value={a.id}>{a.name} ({money(a.balance)})</option>)}
                  </select>
                </label>
              ))}
              <label className="block">Amount (Rs.)
                <input type="number" step="0.01" min="0.01" className={input} value={xfer.amount}
                       onChange={(e) => setXfer({ ...xfer, amount: e.target.value })} /></label>
              <label className="block">Date
                <input type="date" max={today()} className={input} value={xfer.date} onChange={(e) => setXfer({ ...xfer, date: e.target.value })} /></label>
              <label className="block">Notes
                <input className={input} value={xfer.notes} onChange={(e) => setXfer({ ...xfer, notes: e.target.value })} placeholder="e.g. Bank deposit" /></label>
              {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button type="button" onClick={() => setXfer(null)} className="px-4 py-2">Cancel</button>
              <button disabled={busy} className="bg-blue-600 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">Transfer</button>
            </div>
          </form>
        </Modal>
      )}

      {ledger && <Ledger account={ledger} onClose={() => setLedger(null)} />}
    </div>
  )
}