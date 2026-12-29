import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Truck, PackageCheck, Undo2, Ban, Pencil, Printer } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'
import DocPrint from '../../components/DocPrint'
import { distInvoiceDoc, deliveryNoteDoc } from '../../lib/printDocs'
import { STATUS } from './Orders'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const fmt = (d) => (d ? new Date(d).toLocaleString() : '-')

export default function OrderModal({ id, onClose, onChanged }) {
  const navigate = useNavigate()
  const can = useAuth((s) => s.can)

  const [o, setO] = useState(null)
  const [routes, setRoutes] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [mode, setMode] = useState(null)             // 'dispatch' | 'deliver'
  const [form, setForm] = useState({})
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [doc, setDoc] = useState(null)

  useEffect(() => {
    api.get(`/distribution/orders/${id}`).then((r) => setO(r.data))
      .catch((ex) => setErr(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
    api.get('/distribution/routes').then((r) => setRoutes(r.data.filter((x) => x.is_active))).catch(() => {})
    api.get('/distribution/vehicles').then((r) => setVehicles(r.data.filter((x) => x.is_active))).catch(() => {})
  }, [id])

  async function act(path, body, after) {
    setBusy(true); setErr('')
    try {
      const { data } = await api.post(`/distribution/orders/${id}/${path}`, body)
      setO(data); setMode(null)
      onChanged?.()
      after?.(data)
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Error')
    } finally {
      setBusy(false)
    }
  }

  const reasonThen = (path, label) => {
    const reason = prompt(label)
    if (reason && reason.trim()) act(path, { reason: reason.trim() })
  }

  function openDispatch() {
    setErr('')
    setForm({
      route_id: o.route_id || '', vehicle_id: o.vehicle_id || '',
      driver_name: o.driver_name || '', delivery_date: o.delivery_date || new Date().toLocaleDateString('en-CA'),
    })
    setMode('dispatch')
  }
  function openDeliver() {
    setErr('')
    setForm({ receiver_name: o.customer?.name || '', collected_amount: '', method: 'cash', reference: '' })
    setMode('deliver')
  }
  const setF = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (!o) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 text-slate-500">{err || 'Loading...'}
          <button onClick={onClose} className="ml-4 underline">Close</button></div>
      </div>
    )
  }

  const st = o.status
  const input = 'w-full border rounded-lg p-2 mt-1'

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <h3 className="font-bold text-lg">{o.order_no}</h3>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[st]?.[1]}`}>{STATUS[st]?.[0]}</span>
            {o.invoice_no && <span className="font-mono text-sm text-slate-500">{o.invoice_no}</span>}
          </div>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="p-4 space-y-4 text-sm">
          <div className="grid md:grid-cols-3 gap-3">
            <div className="border rounded-xl p-3">
              <div className="text-xs text-slate-500">Customer</div>
              <div className="font-semibold">{o.customer?.name} <span className="text-xs text-slate-400">{o.customer?.code}</span></div>
              <div>{o.customer?.phone}</div>
              <div className="text-slate-500">{o.customer?.address}</div>
              <div className="mt-1 text-xs">Balance: <b className={Number(o.customer?.balance) > 0 ? 'text-red-600' : ''}>{money(o.customer?.balance)}</b></div>
            </div>
            <div className="border rounded-xl p-3 space-y-0.5">
              <div className="text-xs text-slate-500">Delivery</div>
              <div>Route: <b>{o.route?.name || '-'}</b></div>
              <div>Vehicle: <b>{o.vehicle?.reg_no || '-'}</b></div>
              <div>Driver: <b>{o.driver_name || o.vehicle?.driver_name || '-'}</b></div>
              <div>Date: <b>{o.delivery_date ? new Date(o.delivery_date).toLocaleDateString() : '-'}</b></div>
            </div>
            <div className="border rounded-xl p-3 space-y-0.5">
              <div className="text-xs text-slate-500">Payment</div>
              <div>Type: <b>{o.payment_type === 'credit' ? 'Credit' : 'Cash on delivery'}</b></div>
              <div>Total: <b>{money(o.total)}</b></div>
              {st === 'delivered' && <>
                <div>Collected: <b>{money(o.collected_amount)}</b></div>
                <div>Receiver: <b>{o.receiver_name}</b></div>
              </>}
              <div className="text-xs text-slate-400">By {o.creator?.name || '-'} · {fmt(o.created_at)}</div>
            </div>
          </div>

          {o.notes && <div className="bg-slate-50 rounded-lg p-2">Notes: {o.notes}</div>}
          {o.cancel_reason && <div className="bg-red-50 text-red-700 rounded-lg p-2">හේතුව: {o.cancel_reason}</div>}

          <div className="border rounded-xl overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 text-slate-600">
                <tr>{['Item', 'Qty', 'Unit price', 'Disc %', 'Amount'].map((h) => (
                  <th key={h} className="text-left p-2.5 font-semibold">{h}</th>))}</tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id} className="border-t">
                    <td className="p-2.5 font-medium">{i.product_name} {i.strength} <span className="text-xs text-slate-400">{i.dosage_form}</span></td>
                    <td className="p-2.5">{i.qty}</td>
                    <td className="p-2.5">{money(i.unit_price)}</td>
                    <td className="p-2.5">{Number(i.disc_percent) || 0}</td>
                    <td className="p-2.5">{money(i.line_total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t">
                <tr><td colSpan={4} className="p-2.5 text-right text-slate-500">Subtotal</td><td className="p-2.5">{money(o.subtotal)}</td></tr>
                <tr><td colSpan={4} className="p-2.5 text-right text-slate-500">Discount</td><td className="p-2.5">- {money(o.discount_total)}</td></tr>
                <tr><td colSpan={4} className="p-2.5 text-right font-semibold">Total</td><td className="p-2.5 font-bold">{money(o.total)}</td></tr>
              </tfoot>
            </table>
          </div>

          {o.dispatch_items?.length > 0 && (
            <div>
              <div className="font-semibold mb-1">Dispatch කරපු batches (FEFO)</div>
              <div className="border rounded-xl overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>{['Item', 'Batch', 'Expiry', 'Qty'].map((h) => <th key={h} className="text-left p-2 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {o.dispatch_items.map((d) => (
                      <tr key={d.id} className="border-t">
                        <td className="p-2">{d.product_name} {d.strength}</td>
                        <td className="p-2">{d.batch_no}</td>
                        <td className="p-2">{d.expiry_date}</td>
                        <td className="p-2">{d.qty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}

          {/* Dispatch form */}
          {mode === 'dispatch' && (
            <div className="border-2 border-sky-300 bg-sky-50/50 rounded-xl p-4 space-y-3">
              <div className="font-semibold">Dispatch: stock එකෙන් අඩු වෙනවා, invoice හැදෙනවා</div>
              <div className="grid md:grid-cols-4 gap-3">
                <label>Route
                  <select className={input} value={form.route_id} onChange={setF('route_id')}>
                    <option value="">-</option>{routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </label>
                <label>Vehicle
                  <select className={input} value={form.vehicle_id}
                    onChange={(e) => {
                      const v = vehicles.find((x) => String(x.id) === e.target.value)
                      setForm({ ...form, vehicle_id: e.target.value, driver_name: form.driver_name || v?.driver_name || '' })
                    }}>
                    <option value="">-</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.reg_no}</option>)}
                  </select>
                </label>
                <label>Driver
                  <input className={input} value={form.driver_name} onChange={setF('driver_name')} />
                </label>
                <label>Delivery date
                  <input type="date" className={input} value={form.delivery_date} onChange={setF('delivery_date')} />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setMode(null)} className="px-4 py-2">Cancel</button>
                <button disabled={busy}
                  onClick={() => act('dispatch', {
                    route_id: form.route_id || null, vehicle_id: form.vehicle_id || null,
                    driver_name: form.driver_name || null, delivery_date: form.delivery_date || null,
                  }, (d) => setDoc(deliveryNoteDoc(d)))}
                  className="bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                  {busy ? 'Dispatching...' : 'Confirm dispatch'}
                </button>
              </div>
            </div>
          )}

          {/* Deliver form */}
          {mode === 'deliver' && (
            <div className="border-2 border-green-300 bg-green-50/50 rounded-xl p-4 space-y-3">
              <div className="font-semibold">Delivered ලෙස mark කරන්න</div>
              <div className="grid md:grid-cols-4 gap-3">
                <label>Receiver name *
                  <input className={input} value={form.receiver_name} onChange={setF('receiver_name')} />
                </label>
                <label>Collected (Rs.)
                  <div className="flex gap-1">
                    <input type="number" step="0.01" min="0" className={input} value={form.collected_amount}
                           onChange={setF('collected_amount')} placeholder="0.00" />
                    <button type="button" onClick={() => setForm({ ...form, collected_amount: Number(o.total).toFixed(2) })}
                      className="mt-1 text-xs text-blue-600 px-1">Full</button>
                  </div>
                </label>
                <label>Method
                  <select className={input} value={form.method} onChange={setF('method')}>
                    <option value="cash">Cash</option><option value="card">Card</option>
                    <option value="bank">Bank</option><option value="other">Other</option>
                  </select>
                </label>
                <label>Reference
                  <input className={input} value={form.reference} onChange={setF('reference')} placeholder="optional" />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setMode(null)} className="px-4 py-2">Cancel</button>
                <button disabled={busy || !form.receiver_name?.trim()}
                  onClick={() => act('deliver', {
                    receiver_name: form.receiver_name.trim(),
                    collected_amount: form.collected_amount === '' ? 0 : Number(form.collected_amount),
                    method: form.method, reference: form.reference || null,
                  })}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                  {busy ? 'Saving...' : 'Confirm delivered'}
                </button>
              </div>
            </div>
          )}

          {/* Actions */}
          {!mode && (
            <div className="flex flex-wrap gap-2 border-t pt-3">
              {st === 'pending' && can('distribution.order.create') && (
                <button onClick={() => navigate(`/distribution/orders/${o.id}/edit`)}
                  className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700"><Pencil size={16} /> Edit</button>
              )}
              {st === 'pending' && can('distribution.order.dispatch') && (
                <button onClick={openDispatch}
                  className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl px-4 py-2 font-semibold"><Truck size={16} /> Dispatch</button>
              )}
              {st === 'pending' && can('distribution.order.cancel') && (
                <button onClick={() => reasonThen('cancel', 'Cancel කරන හේතුව?')}
                  className="flex items-center gap-2 border border-red-300 text-red-600 rounded-xl px-4 py-2 font-semibold"><Ban size={16} /> Cancel order</button>
              )}
              {st === 'dispatched' && can('distribution.order.deliver') && (
                <button onClick={openDeliver}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white rounded-xl px-4 py-2 font-semibold"><PackageCheck size={16} /> Mark delivered</button>
              )}
              {st === 'dispatched' && can('distribution.order.dispatch') && (
                <button onClick={() => reasonThen('return', 'Return කරන හේතුව? (stock ආපහු එකතු වෙනවා)')}
                  className="flex items-center gap-2 border border-red-300 text-red-600 rounded-xl px-4 py-2 font-semibold"><Undo2 size={16} /> Return to stock</button>
              )}
              {['dispatched', 'delivered'].includes(st) && (
                <>
                  <button onClick={() => setDoc(distInvoiceDoc(o))}
                    className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700"><Printer size={16} /> Invoice</button>
                  <button onClick={() => setDoc(deliveryNoteDoc(o))}
                    className="flex items-center gap-2 border rounded-xl px-4 py-2 font-semibold text-slate-700"><Printer size={16} /> Delivery note</button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {doc && <DocPrint doc={doc} onClose={() => setDoc(null)} />}
    </div>
  )
}