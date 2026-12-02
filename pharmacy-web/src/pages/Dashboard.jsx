import { ShoppingCart, ShoppingBag, TrendingUp, Package, ArrowUp } from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, BarChart, Bar, Legend,
} from 'recharts'

// ---- demo data (පස්සේ API එකෙන්) ----
const kpis = [
  { label: 'Total Sales', value: 'Rs. 1,250,750', change: '12.5%', icon: ShoppingCart, cls: 'from-blue-600 to-blue-400' },
  { label: 'Total Purchases', value: 'Rs. 980,250', change: '8.3%', icon: ShoppingBag, cls: 'from-emerald-600 to-emerald-400' },
  { label: 'Gross Profit', value: 'Rs. 270,500', change: '18.7%', icon: TrendingUp, cls: 'from-violet-600 to-violet-400' },
  { label: 'Stock Value', value: 'Rs. 2,450,000', change: '6.1%', icon: Package, cls: 'from-cyan-600 to-cyan-400' },
]
const category = [
  { name: 'Tablets', value: 35.2, color: '#2563eb' },
  { name: 'Syrups', value: 28.5, color: '#f59e0b' },
  { name: 'Capsules', value: 20.1, color: '#10b981' },
  { name: 'Injectables', value: 10.3, color: '#8b5cf6' },
  { name: 'Others', value: 5.9, color: '#06b6d4' },
]
const trend = [
  { m: 'Jun', v: 360000 }, { m: 'Jul', v: 500000 }, { m: 'Aug', v: 620000 },
  { m: 'Sep', v: 520000 }, { m: 'Oct', v: 700000 }, { m: 'Nov', v: 820000 },
]
const purVsSales = [
  { name: 'Sales', value: 1250000, color: '#2563eb' },
  { name: 'Purchases', value: 980250, color: '#34d399' },
]
const branches = [
  { name: 'Main Branch', sales: 650, profit: 210 },
  { name: 'Branch 02', sales: 420, profit: 130 },
  { name: 'Branch 03', sales: 380, profit: 120 },
]
const warehouses = [
  { name: 'Main Warehouse', value: 3200, color: '#2563eb' },
  { name: 'Branch 02', value: 2400, color: '#f59e0b' },
  { name: 'Branch 03', value: 1700, color: '#10b981' },
]
const top = [
  { name: 'Paracetamol 500mg', units: 12540, color: '#2563eb' },
  { name: 'Amoxicillin 500mg', units: 10200, color: '#10b981' },
  { name: 'Omeprazole 20mg', units: 8750, color: '#f59e0b' },
  { name: 'Vitamin C 500mg', units: 7420, color: '#8b5cf6' },
  { name: 'Cetirizine 10mg', units: 6980, color: '#06b6d4' },
]

const fmtK = (n) => (n >= 1000000 ? n / 1000000 + 'M' : n / 1000 + 'K')

function Card({ title, children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-slate-100 p-4 ${className}`}>
      <h3 className="font-semibold text-slate-800 mb-3">{title}</h3>
      {children}
    </div>
  )
}

function Donut({ data, center }) {
  return (
    <div className="relative h-52">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={1}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
        {center}
      </div>
    </div>
  )
}

function Legend2({ data, suffix = '%' }) {
  return (
    <div className="space-y-1 text-sm">
      {data.map((d) => (
        <div key={d.name} className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
          <span className="flex-1">{d.name}</span>
          <span className="font-medium">{d.value.toLocaleString()}{suffix}</span>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const maxUnits = Math.max(...top.map((t) => t.units))
  const totalStock = warehouses.reduce((a, b) => a + b.value, 0)

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Dashboard</h1>
        <p className="text-slate-500 text-sm">Welcome back! Here's your pharmacy overview.</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className={`rounded-2xl p-4 text-white bg-gradient-to-br ${k.cls} flex items-center gap-4`}>
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center"><Icon /></div>
              <div>
                <div className="text-sm opacity-90">{k.label}</div>
                <div className="text-xl font-bold">{k.value}</div>
                <div className="text-sm flex items-center gap-1"><ArrowUp size={14} />{k.change}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Row 1 */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Sales by Category">
          <div className="grid grid-cols-2 items-center">
            <Donut data={category} center={<><div className="font-bold">Rs. 1.25M</div><div className="text-xs text-slate-500">Total Sales</div></>} />
            <Legend2 data={category} />
          </div>
        </Card>

        <Card title="Monthly Sales Trend">
          <div className="h-52">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="m" />
                <YAxis tickFormatter={fmtK} />
                <Tooltip formatter={(v) => 'Rs. ' + v.toLocaleString()} />
                <Area type="monotone" dataKey="v" stroke="#2563eb" strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Purchase vs Sales">
          <div className="grid grid-cols-2 items-center">
            <Donut data={purVsSales} center={<><div className="text-2xl font-bold">56%</div><div className="text-xs text-slate-500">Sales</div></>} />
            <div className="space-y-3 text-sm">
              <div><span className="text-blue-600 font-medium">Sales</span><div>Rs. 1.25M (56.0%)</div></div>
              <div><span className="text-emerald-500 font-medium">Purchases</span><div>Rs. 0.98M (44.0%)</div></div>
            </div>
          </div>
        </Card>
      </div>

      {/* Row 2 */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Branch Performance">
          <div className="h-52">
            <ResponsiveContainer>
              <BarChart data={branches}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => v + 'K'} />
                <Tooltip formatter={(v) => v + 'K'} />
                <Legend />
                <Bar dataKey="sales" name="Sales" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Stock by Warehouse">
          <div className="grid grid-cols-2 items-center">
            <Donut data={warehouses} center={<><div className="text-xl font-bold">{totalStock.toLocaleString()}</div><div className="text-xs text-slate-500">Total Stock</div></>} />
            <div className="space-y-2 text-sm">
              {warehouses.map((w) => (
                <div key={w.name} className="flex items-start gap-2">
                  <span className="w-2.5 h-2.5 rounded-full mt-1.5" style={{ background: w.color }} />
                  <div>
                    <div>{w.name}</div>
                    <div className="text-slate-500">{w.value.toLocaleString()} ({Math.round((w.value / totalStock) * 100)}%)</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Top Selling Medicines">
          <div className="space-y-3">
            {top.map((t, i) => (
              <div key={t.name} className="flex items-center gap-3 text-sm">
                <span className="w-4 text-slate-500">{i + 1}</span>
                <span className="w-36 truncate">{t.name}</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${(t.units / maxUnits) * 100}%`, background: t.color }} />
                </div>
                <span className="w-20 text-right text-slate-600">{t.units.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}