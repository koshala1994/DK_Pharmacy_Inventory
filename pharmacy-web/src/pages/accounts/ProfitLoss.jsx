import { useEffect, useState } from 'react'
import api from '../../api/client'

const money = (n) => 'Rs. ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const today = () => new Date().toLocaleDateString('en-CA')
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('en-CA') }

function L({ label, value, indent, bold, neg, big }) {
  return (
    <div className={`flex justify-between py-1.5 ${bold ? 'font-bold border-t mt-1 pt-2' : ''} ${big ? 'text-lg' : ''} ${indent ? 'pl-5 text-slate-600' : ''}`}>
      <span>{label}</span>
      <span className={Number(value) < 0 || neg ? 'text-red-600' : ''}>{neg ? '− ' : ''}{money(Math.abs(value))}</span>
    </div>
  )
}

export default function ProfitLoss() {
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(today())
  const [all, setAll] = useState(false)
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/accounts/profit-loss', { params: { from, to, all: all ? 1 : 0 } })
      .then((r) => { setD(r.data); setErr('') })
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  }, [from, to, all])

  return (
    <div className="p-6 space-y-4 max-w-4xl">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-blue-950 mr-auto">Profit & Loss</h1>
        <label className="flex items-center gap-2 text-sm">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded-lg p-2" /></label>
        <label className="flex items-center gap-2 text-sm">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded-lg p-2" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> හැම location එකම</label>
      </div>
      {err && <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3">{err}</div>}

      {d && (
        <>
          <div className="grid md:grid-cols-3 gap-3">
            <div className="bg-white border rounded-2xl p-4"><div className="text-xs text-slate-500">Revenue</div><div className="text-xl font-bold">{money(d.revenue.total)}</div></div>
            <div className="bg-white border rounded-2xl p-4"><div className="text-xs text-slate-500">Gross profit · {d.gross_margin}%</div><div className="text-xl font-bold">{money(d.gross_profit)}</div></div>
            <div className={`rounded-2xl p-4 text-white ${d.net_profit >= 0 ? 'bg-green-600' : 'bg-red-600'}`}>
              <div className="text-xs text-white/80">Net profit</div><div className="text-xl font-bold">{money(d.net_profit)}</div></div>
          </div>

          <div className="bg-white border rounded-2xl p-5 text-sm">
            <div className="font-semibold text-slate-500 mb-1">REVENUE</div>
            <L label="POS sales" value={d.revenue.pos_sales} indent />
            <L label="Distribution sales" value={d.revenue.distribution} indent />
            <L label="Sale returns" value={d.revenue.returns} indent neg />
            <L label="Total revenue" value={d.revenue.total} bold />

            <div className="font-semibold text-slate-500 mt-5 mb-1">COST OF GOODS SOLD (batch cost)</div>
            <L label="POS" value={d.cogs.pos} indent />
            <L label="Distribution" value={d.cogs.distribution} indent />
            <L label="Total COGS" value={d.cogs.total} bold neg />

            <L label="GROSS PROFIT" value={d.gross_profit} bold big />

            <div className="font-semibold text-slate-500 mt-5 mb-1">EXPENSES</div>
            {d.expenses.items.length === 0 && <div className="pl-5 text-slate-400 py-1">Expenses නැහැ.</div>}
            {d.expenses.items.map((e) => <L key={e.category} label={e.category} value={e.total} indent />)}
            <L label="Total expenses" value={d.expenses.total} bold neg />
            <div className="font-semibold text-slate-500 mt-5 mb-1">PAYROLL (HR)</div>
            <L label="Gross salaries" value={d.payroll?.gross} indent />
            <L label="Employer EPF (12%)" value={d.payroll?.employer_epf} indent />
            <L label="Employer ETF (3%)" value={d.payroll?.etf} indent />
            <L label="Total payroll cost" value={d.payroll?.total} bold neg />

            <L label="NET PROFIT" value={d.net_profit} bold big />
            <div className="text-xs text-slate-400 mt-3">Discounts given: {money(d.revenue.discounts_given)} (revenue එකෙන් දැනටමත් අඩු කරලා)</div>
          </div>

          <div className="grid md:grid-cols-4 gap-3 text-sm">
            {[['Receivables (customers)', d.position.receivables], ['Payables (suppliers)', d.position.payables],
              ['Cash accounts', d.position.cash], ['Bank accounts', d.position.bank]].map(([l, v]) => (
              <div key={l} className="bg-white border rounded-2xl p-4"><div className="text-xs text-slate-500">{l}</div><div className="text-lg font-bold">{money(v)}</div></div>
            ))}
          </div>
          <div className="text-xs text-slate-500">
            Cost එක ගන්නේ විකුණපු batch එකේ cost price එකෙන්. Purchases (GRN) P&L එකට සෘජුව නොයන්නේ, විකිණෙනකොට COGS ලෙස යන නිසා. Returns restock කරපු ඒවා නම් COGS එකෙන් අඩු වෙනවා.
          </div>
        </>
      )}
    </div>
  )
}