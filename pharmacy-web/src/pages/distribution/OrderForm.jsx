import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Search, Trash2, X, User } from 'lucide-react'
import api from '../../api/client'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)

export default function OrderForm() {
  const { id } = useParams()                    // edit නම් id එක තියෙනවා
  const navigate = useNavigate()

  const [customer, setCustomer] = useState(null)
  const [paymentType, setPaymentType] = useState('credit')
  const [routeId, setRouteId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [driver, setDriver] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState([])
  const [routes, setRoutes] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [busy, setBusy] = useState(false)
  const [errs, setErrs] = useState([])

  // customer search
  const [cq, setCq] = useState('')
  const [cres, setCres] = useState([])
  const [copen, setCopen] = useState(false)
  // product search
  const [pq, setPq] = useState('')
  const [pres, setPres] = useState([])
  const [popen, setPopen] = useState(false)

  useEffect(() => {
    api.get('/distribution/routes').then((r) => setRoutes(r.data.filter((x) => x.is_active))).catch(() => {})
    api.get('/distribution/vehicles').then((r) => setVehicles(r.data.filter((x) => x.is_active))).catch(() => {})
  }, [])

  // edit: order එක load
  useEffect(() => {
    if (!id) return
    api.get(`/distribution/orders/${id}`).then(({ data: o }) => {
      if (o.status !== 'pending') { setErrs(['Pending order එකක් විතරයි edit කරන්න පුළුවන්.']); return }
      setCustomer(o.customer)
      setPaymentType(o.payment_type)
      setRouteId(o.route_id || ''); setVehicleId(o.vehicle_id || '')
      setDriver(o.driver_name || ''); setDeliveryDate(o.delivery_date || ''); setNotes(o.notes || '')
      setLines(o.items.map((i) => ({
        product_id: i.product_id, name: i.product_name, strength: i.strength, form: i.dosage_form,
        qty: i.qty, unit_price: i.unit_price, disc_percent: i.disc_percent, stock: null,
      })))
    }).catch((ex) => setErrs([ex.response?.data?.message || 'Order load වුණේ නැහැ.']))
  }, [id])

  useEffect(() => {
    if (!copen) return
    const t = setTimeout(() => {
      api.get('/distribution/customers', { params: { q: cq } }).then((r) => setCres(r.data)).catch(() => setCres([]))
    }, 150)
    return () => clearTimeout(t)
  }, [cq, copen])

  useEffect(() => {
    if (!popen || !pq.trim()) { setPres([]); return }
    const t = setTimeout(() => {
      api.get('/distribution/products', { params: { q: pq } }).then((r) => setPres(r.data)).catch(() => setPres([]))
    }, 150)
    return () => clearTimeout(t)
  }, [pq, popen])

  function addProduct(p) {
    setLines((ls) => (ls.some((l) => l.product_id === p.id) ? ls : [...ls, {
      product_id: p.id, name: p.name, strength: p.strength, form: p.dosage_form,
      qty: 1, unit_price: p.price, disc_percent: 0, stock: p.stock_qty,
    }]))
    setPq(''); setPres([])
  }
  const setLine = (pid, patch) => setLines((ls) => ls.map((l) => (l.product_id === pid ? { ...l, ...patch } : l)))
  const remove = (pid) => setLines((ls) => ls.filter((l) => l.product_id !== pid))

  const lineGross = (l) => (Number(l.qty) || 0) * (Number(l.unit_price) || 0)
  const lineDisc = (l) => (lineGross(l) * (Number(l.disc_percent) || 0)) / 100
  const subtotal = lines.reduce((a, l) => a + lineGross(l), 0)
  const discount = lines.reduce((a, l) => a + lineDisc(l), 0)
  const total = subtotal - discount

  const bal = customer ? Number(customer.balance) : 0
  const limit = customer ? Number(customer.credit_limit) : 0
  const creditBlocked = paymentType === 'credit' && customer && !customer.credit_allowed
  const overLimit = paymentType === 'credit' && customer?.credit_allowed && limit > 0 && bal + total > limit + 0.001

  async function submit(e) {
    e.preventDefault()
    setErrs([])
    if (!customer) return setErrs(['Customer කෙනෙක් තෝරන්න.'])
    if (!lines.length) return setErrs(['අඩුම තරමින් item එකක් එකතු කරන්න.'])
    if (creditBlocked) return setErrs(['මේ customer ට credit දීලා නැහැ. Payment type එක Cash කරන්න.'])

    const payload = {
      customer_id: customer.id, payment_type: paymentType,
      route_id: routeId || null, vehicle_id: vehicleId || null,
      driver_name: driver || null, delivery_date: deliveryDate || null, notes: notes || null,
      items: lines.map((l) => ({
        product_id: l.product_id, qty: Number(l.qty), unit_price: Number(l.unit_price),
        disc_percent: Number(l.disc_percent) || 0,
      })),
    }

    setBusy(true)
    try {
      if (id) await api.put(`/distribution/orders/${id}`, payload)
      else await api.post('/distribution/orders', payload)
      navigate('/distribution/orders')
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErrs(e2 ? Object.values(e2).flat() : [ex.response?.data?.message || 'Something went wrong.'])
    } finally {
      setBusy(false)
    }
  }

  const input = 'w-full border rounded-lg p-2 mt-1'

  return (
    <form onSubmit={submit} className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">{id ? 'Edit Order' : 'New Distribution Order'}</h1>
        <p className="text-sm text-slate-500">Order එක save කරද්දී stock වෙනස් වෙන්නේ නැහැ. Dispatch කරද්දී තමයි stock අඩු වෙන්නේ.</p>
      </div>

      {errs.length > 0 && (
        <div className="bg-red-50 text-red-700 text-sm rounded-xl p-3 space-y-1">{errs.map((m, i) => <div key={i}>{m}</div>)}</div>
      )}

      <div className="bg-white rounded-2xl border p-4 grid md:grid-cols-3 gap-4 text-sm">
        {/* customer */}
        <div className="md:col-span-2">
          <div className="mb-1">Customer *</div>
          {customer ? (
            <div className="flex items-center gap-3 border rounded-xl bg-blue-50/60 px-3 py-2">
              <User size={18} className="text-blue-600" />
              <div className="flex-1">
                <div className="font-semibold">{customer.name} <span className="text-xs font-normal text-slate-500">{customer.code} · {customer.phone}</span></div>
                <div className="text-xs text-slate-500">{customer.address}</div>
                <div className="text-xs">
                  Balance: <b className={bal > 0 ? 'text-red-600' : ''}>{money(bal)}</b>
                  {' · '}{customer.credit_allowed ? (limit > 0 ? `Credit limit ${money(limit)}` : 'Credit: no limit') : 'Credit නැහැ'}
                </div>
              </div>
              {!id && <button type="button" onClick={() => setCustomer(null)} className="text-slate-400 hover:text-red-500"><X size={16} /></button>}
            </div>
          ) : (
            <div className="relative">
              <div className="flex items-center gap-2 border rounded-xl px-3 py-2">
                <Search size={16} className="text-slate-400" />
                <input value={cq} onChange={(e) => { setCq(e.target.value); setCopen(true) }}
                  onFocus={() => setCopen(true)} onBlur={() => setTimeout(() => setCopen(false), 150)}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
                  placeholder="Customer name / phone / code..." className="w-full outline-none" />
              </div>
              {copen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-60 overflow-y-auto">
                  {cres.length === 0 && <div className="px-4 py-3 text-slate-400">Customers නැහැ.</div>}
                  {cres.map((c) => (
                    <button type="button" key={c.id} onMouseDown={(e) => { e.preventDefault(); setCustomer(c); setCq('') }}
                      className="w-full text-left px-4 py-2 border-b last:border-b-0 hover:bg-blue-50">
                      <div className="font-medium">{c.name} <span className="text-xs text-slate-500">{c.phone} · {c.code}</span></div>
                      <div className="text-xs text-slate-500">{c.address}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1">Payment type</div>
          <div className="flex rounded-xl border overflow-hidden">
            {[['credit', 'Credit'], ['cash', 'Cash on delivery']].map(([k, l]) => (
              <button type="button" key={k} onClick={() => setPaymentType(k)}
                className={`flex-1 py-2 ${paymentType === k ? 'bg-blue-600 text-white font-semibold' : 'bg-white text-slate-600'}`}>{l}</button>
            ))}
          </div>
        </div>

        <label>Route
          <select className={input} value={routeId} onChange={(e) => setRouteId(e.target.value)}>
            <option value="">-</option>{routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label>Vehicle
          <select className={input} value={vehicleId}
            onChange={(e) => {
              const v = vehicles.find((x) => String(x.id) === e.target.value)
              setVehicleId(e.target.value)
              if (v && !driver) setDriver(v.driver_name || '')
            }}>
            <option value="">-</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.reg_no}</option>)}
          </select>
        </label>
        <label>Driver
          <input className={input} value={driver} onChange={(e) => setDriver(e.target.value)} />
        </label>
        <label>Delivery date
          <input type="date" className={input} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
        </label>
        <label className="md:col-span-2">Notes
          <input className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        {creditBlocked && (
          <div className="md:col-span-3 bg-red-50 text-red-700 rounded-lg p-2">
            මේ customer ට credit දීලා නැහැ. Payment type එක <b>Cash on delivery</b> කරන්න, නැත්නම් Customers page එකෙන් "Credit allowed" කරන්න.
          </div>
        )}
        {overLimit && (
          <div className="md:col-span-3 bg-amber-50 text-amber-800 rounded-lg p-2">
            Credit limit එක ඉක්මවනවා (දැනට හිඟය {money(bal)} + මේ order එක {money(total)} &gt; limit {money(limit)}). Dispatch කරද්දී block වෙනවා.
          </div>
        )}
      </div>

      {/* product search */}
      <div className="relative">
        <div className="flex items-center gap-2 border rounded-xl px-3 py-2 bg-white">
          <Search size={18} className="text-slate-400" />
          <input value={pq} onChange={(e) => { setPq(e.target.value); setPopen(true) }}
            onFocus={() => setPopen(true)} onBlur={() => setTimeout(() => setPopen(false), 150)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
            placeholder="Product එකක් search කරන්න (name / code / barcode)..." className="w-full outline-none" />
        </div>
        {popen && pq.trim() && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg z-20 max-h-72 overflow-y-auto">
            {pres.length === 0 && <div className="px-4 py-3 text-sm text-slate-400">Products නැහැ.</div>}
            {pres.map((p) => (
              <button type="button" key={p.id} onMouseDown={(e) => { e.preventDefault(); addProduct(p) }}
                disabled={lines.some((l) => l.product_id === p.id)}
                className="w-full text-left px-4 py-2 border-b last:border-b-0 hover:bg-blue-50 disabled:bg-green-50 flex items-center gap-3 text-sm">
                <div className="flex-1">
                  <div className="font-medium">{p.name} {p.strength} <span className="text-xs text-slate-500">{p.dosage_form}</span></div>
                  <div className="text-xs text-slate-500">{p.code}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{money(p.price)}</div>
                  <div className={`text-xs ${p.stock_qty > 0 ? 'text-slate-500' : 'text-red-600'}`}>Stock {p.stock_qty}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>{['#', 'Product', 'Stock (මෙතන)', 'Qty', 'Unit price', 'Disc %', 'Amount', ''].map((h) => (
              <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>))}</tr>
          </thead>
          <tbody>
            {lines.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-slate-400">උඩින් search කරලා products එකතු කරන්න.</td></tr>}
            {lines.map((l, i) => (
              <tr key={l.product_id} className="border-t">
                <td className="p-3">{i + 1}</td>
                <td className="p-3">
                  <div className="font-medium">{l.name} {l.strength}</div>
                  <div className="text-xs text-slate-500">{l.form}</div>
                </td>
                <td className={`p-3 ${l.stock !== null && Number(l.qty) > l.stock ? 'text-red-600 font-semibold' : ''}`}>
                  {l.stock === null ? '-' : l.stock}
                  {l.stock !== null && Number(l.qty) > l.stock && <div className="text-xs">stock මදියි</div>}
                </td>
                <td className="p-3"><input type="number" min="1" value={l.qty}
                  onChange={(e) => setLine(l.product_id, { qty: e.target.value })} className="w-20 border rounded-lg p-2" /></td>
                <td className="p-3"><input type="number" min="0" step="0.01" value={l.unit_price}
                  onChange={(e) => setLine(l.product_id, { unit_price: e.target.value })} className="w-28 border rounded-lg p-2" /></td>
                <td className="p-3"><input type="number" min="0" max="100" step="0.01" value={l.disc_percent}
                  onChange={(e) => setLine(l.product_id, { disc_percent: e.target.value })} className="w-20 border rounded-lg p-2" /></td>
                <td className="p-3 font-medium whitespace-nowrap">{money(lineGross(l) - lineDisc(l))}</td>
                <td className="p-3"><button type="button" onClick={() => remove(l.product_id)} className="text-red-500"><Trash2 size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm text-slate-600">
          Subtotal {money(subtotal)} · Discount {money(discount)} · <b className="text-lg text-blue-900">Total {money(total)}</b>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate('/distribution/orders')} className="px-4 py-2">Cancel</button>
          <button disabled={busy}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-6 py-2.5 font-semibold">
            {busy ? 'Saving...' : id ? 'Save changes' : 'Create order'}
          </button>
        </div>
      </div>
    </form>
  )
}