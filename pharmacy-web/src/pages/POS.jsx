import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search, Barcode, Minus, Plus, Trash2, Banknote, CreditCard, Landmark, MoreHorizontal,
  Check, Printer, FileUp, Pause, ShoppingCart, ScanLine, X, Eye, Play, ClipboardList, Monitor,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../store/auth'
import { useBranch } from '../store/branch'
import Receipt from '../components/Receipt'
import usePosCatalog from '../hooks/usePosCatalog'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)
const daysTo = (d) => Math.ceil((new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000)

// ---- cart line helpers ----
const lineFrom = (p, b, qty = 1) => ({
  key: b.id, productId: p.id, name: p.name, strength: p.strength, form: p.dosage_form,
  rx: !!p.requires_prescription,
  batchNo: b.batch_no, expiry: b.expiry_date, price: Number(b.selling_price), stock: b.qty_on_hand,
  qty, disc: 0, discType: '%',
})
const lineGross = (i) => i.qty * i.price
const lineDisc = (i) => {
  const d = Number(i.disc) || 0
  const raw = i.discType === '%' ? (lineGross(i) * d) / 100 : d
  return Math.min(Math.max(raw, 0), lineGross(i))
}
const lineNet = (i) => lineGross(i) - lineDisc(i)
const billTotal = (cart, discount) => {
  const afterItem = cart.reduce((a, i) => a + lineNet(i), 0)
  return afterItem - (afterItem * (Number(discount) || 0)) / 100
}

// ---- draft (අවසන් නොකළ bill එක server එකේ temp table එකට) ----
const draftPayload = (cart, discount, terminalId) => ({
  terminal_id: terminalId ?? null,
  discount: Number(discount) || 0,
  cart: cart.map((i) => ({ key: i.key, qty: i.qty, disc: Number(i.disc) || 0, discType: i.discType })),
})

// Tab වහද්දී / PC off වෙද්දී / වෙන page එකකට යද්දී: keepalive request එකකින් save කරනවා
function flushDraft(state) {
  const { cart, discount, terminalId, ready } = state
  if (!ready || !cart.length) return
  fetch(`${API}/pos/draft`, {
    method: 'PUT',
    keepalive: true,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      'X-Branch-Id': localStorage.getItem('branchId') || '',
    },
    body: JSON.stringify(draftPayload(cart, discount, terminalId)),
  }).catch(() => {})
}

// ---- held bills persistence (මේ PC එකේ) ----
const HELD_KEY = 'pos_held_bills'
const HELD_NO_KEY = 'pos_held_counter'
const loadHeld = () => { try { return JSON.parse(localStorage.getItem(HELD_KEY)) || [] } catch { return [] } }
const loadCounter = () => { try { return Number(localStorage.getItem(HELD_NO_KEY)) || 0 } catch { return 0 } }
const saveHeld = (list, counter) => {
  try {
    localStorage.setItem(HELD_KEY, JSON.stringify(list))
    localStorage.setItem(HELD_NO_KEY, String(counter))
  } catch { /* storage unavailable */ }
}
const billLabel = (n) => 'H-' + String(n).padStart(3, '0')

export default function POS() {
  const can = useAuth((s) => s.can)
  const canDiscount = can('pos.sale.discount')
  const branchId = useBranch((s) => s.branchId)
  const catalog = usePosCatalog(branchId)

  // ---- terminal (මේ PC එක කුමන POS එකද) ----
  const TKEY = `pos_terminal_${branchId}`
  const [terminals, setTerminals] = useState([])
  const [terminal, setTerminal] = useState(null)
  const [pickTerminal, setPickTerminal] = useState(false)

  function chooseTerminal(t) {
    localStorage.setItem(TKEY, String(t.id))
    setTerminal(t)
    setPickTerminal(false)
  }

  useEffect(() => {
    if (!branchId) return
    api.get('/pos/terminals').then((r) => {
      setTerminals(r.data)
      const saved = Number(localStorage.getItem(TKEY))
      const found = r.data.find((t) => t.id === saved)
      if (found) setTerminal(found)
      else if (r.data.length === 1) chooseTerminal(r.data[0])
      else setPickTerminal(true)
    }).catch(() => {})
  }, [branchId])

  // ---- state ----
  const [cart, setCart] = useState([])
  const [q, setQ] = useState('')
  const [serverResults, setServerResults] = useState([])
  const [notice, setNotice] = useState('')
  const [restoreMsg, setRestoreMsg] = useState('')
  const [payTab, setPayTab] = useState('Cash')
  const [received, setReceived] = useState('')
  const [payRef, setPayRef] = useState('')
  const [discount, setDiscount] = useState(0)
  const [rxOk, setRxOk] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saleErr, setSaleErr] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [lastSale, setLastSale] = useState(null)
  const [settled, setSettled] = useState(null)   // ඉවර වුණ bill එකේ Total / Received / Balance
  const [autoReceipt, setAutoReceipt] = useState(() => localStorage.getItem('pos_auto_receipt') === '1')

  const [held, setHeld] = useState(loadHeld)
  const [heldCounter, setHeldCounter] = useState(loadCounter)

  const searchRef = useRef()
  const fileRef = useRef()
  const [scanning, setScanning] = useState(false)
  const [scan, setScan] = useState(null) // {image, items:[{p, b, qty}]}
  const [reviewOpen, setReviewOpen] = useState(false)
  const [verified, setVerified] = useState(false)

  const flash = (m) => { setNotice(m); setTimeout(() => setNotice(''), 3000) }

  // ---- draft auto-save / restore ----
  const [draftReady, setDraftReady] = useState(false)
  const draftTimer = useRef()
  const draftChecked = useRef(false)
  const hadDraft = useRef(false)
  const live = useRef({ cart: [], discount: 0, terminalId: null, ready: false })
  live.current = { cart, discount, terminalId: terminal?.id ?? null, ready: draftReady }

  function clearDraftNow() {
    clearTimeout(draftTimer.current)
    hadDraft.current = false
    api.delete('/pos/draft').catch(() => {})
  }

  // POS open වුණාම (login වුණාම): කලින් අවසන් නොකළ bill එක restore
  useEffect(() => {
    if (!catalog.ready || draftChecked.current) return
    draftChecked.current = true

    api.get('/pos/draft')
      .then(({ data }) => {
        const saved = data?.data
        if (!saved?.cart?.length) return

        const lines = []
        let dropped = 0
        saved.cart.forEach((s) => {
          const f = catalog.findBatch(s.key)       // දැන් තියෙන stock / මිල / expiry
          if (!f) { dropped += 1; return }
          lines.push({
            ...lineFrom(f.p, f.b, Math.min(Number(s.qty) || 1, f.b.qty_on_hand)),
            disc: s.disc || 0,
            discType: s.discType || '%',
          })
        })

        if (!lines.length) { api.delete('/pos/draft').catch(() => {}); return }

        setCart(lines)
        setDiscount(saved.discount || 0)
        hadDraft.current = true
        setRestoreMsg(
          `කලින් අවසන් නොකළ bill එක restore කළා (${lines.length} items).` +
          (dropped ? ` Stock/expiry වෙනස් වීම නිසා ${dropped} item එකක් අයින් වුණා.` : '')
        )
      })
      .catch(() => {})
      .finally(() => setDraftReady(true))
  }, [catalog.ready])

  // cart වෙනස් වෙද්දී තත්පර 0.6කට පස්සේ save (හිස් නම් draft එක මකනවා)
  useEffect(() => {
    if (!draftReady) return
    clearTimeout(draftTimer.current)
    draftTimer.current = setTimeout(() => {
      if (!cart.length) {
        if (hadDraft.current) { hadDraft.current = false; api.delete('/pos/draft').catch(() => {}) }
      } else {
        hadDraft.current = true
        api.put('/pos/draft', draftPayload(cart, discount, terminal?.id)).catch(() => {})
      }
    }, 600)
    return () => clearTimeout(draftTimer.current)
  }, [cart, discount, draftReady])

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flushDraft(live.current) }
    const onPageHide = () => flushDraft(live.current)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
      flushDraft(live.current)               // වෙන page එකකට යද්දීත් save
    }
  }, [])

  // ---- search: catalog ready නම් local (instant), නැත්නම් server ----
  const localResults = useMemo(
    () => (catalog.ready && q.trim() ? catalog.search(q) : null),
    [q, catalog.ready, catalog.rev]
  )
  const results = localResults ?? serverResults

  useEffect(() => {
    if (catalog.ready) return
    if (!q.trim()) { setServerResults([]); return }
    const t = setTimeout(() => {
      api.get('/pos/products', { params: { q } }).then((r) => setServerResults(r.data)).catch(() => setServerResults([]))
    }, 200)
    return () => clearTimeout(t)
  }, [q, catalog.ready])

  // Enter (barcode scanner): FEFO batch එක auto add
  async function onSearchEnter(e) {
    if (e.key !== 'Enter' || !q.trim()) return
    e.preventDefault()
    const code = q.trim()

    if (catalog.ready) {
      const hit = catalog.findBarcode(code) || results[0] || null
      if (hit && hit.batches[0]) { addLine(hit, hit.batches[0]); setQ(''); setServerResults([]) }
      else flash('Stock එකේ නැහැ.')
      return
    }

    try {
      const { data } = await api.get('/pos/products', { params: { q: code } })
      const hit = data.find((p) => p.barcode === code) || data[0]
      if (hit && hit.batches[0]) { addLine(hit, hit.batches[0]); setQ(''); setServerResults([]) }
      else flash('Stock එකේ නැහැ.')
    } catch { flash('Search failed.') }
  }

  // ---- cart ----
  function addLine(p, b, qty = 1) {
    setSettled(null)          // ඊළඟ item එක scan කළාම කලින් bill එකේ Balance එක 0 වෙනවා
    setRestoreMsg('')
    setCart((c) => {
      const ex = c.find((i) => i.key === b.id)
      if (ex) {
        const next = Math.min(ex.qty + qty, ex.stock)
        if (next === ex.qty) flash(`මේ batch එකේ තියෙන්නේ ${ex.stock} යි.`)
        return c.map((i) => (i.key === b.id ? { ...i, qty: next } : i))
      }
      return [...c, lineFrom(p, b, Math.min(qty, b.qty_on_hand))]
    })
  }
  const setQty = (key, qty) =>
    setCart((c) => c.map((i) => (i.key === key ? { ...i, qty: Math.min(Math.max(1, qty), i.stock) } : i)))
  const setItemDisc = (key, patch) => setCart((c) => c.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  const remove = (key) => setCart((c) => c.filter((i) => i.key !== key))

  // ---- totals ----
  const gross = cart.reduce((a, i) => a + lineGross(i), 0)
  const itemDiscTotal = cart.reduce((a, i) => a + lineDisc(i), 0)
  const afterItem = gross - itemDiscTotal
  const discAmt = (afterItem * (Number(discount) || 0)) / 100
  const total = afterItem - discAmt
  const change = Math.max(0, (Number(received) || 0) - total)
  const needsRx = cart.some((i) => i.rx)

  function resetSale() {
    setCart([]); setReceived(''); setPayRef(''); setDiscount(0)
    setRxOk(false); setSaleErr(''); setScan(null)
  }

  function newSale() {
    resetSale(); setSettled(null); setRestoreMsg(''); clearDraftNow()
    setTimeout(() => searchRef.current?.focus(), 50)
  }

  // ---- complete sale (DB එකට save) ----
  async function completeSale() {
    if (!cart.length || saving) return
    setSaleErr('')
    if (!terminal) { setPickTerminal(true); return setSaleErr('මුලින් මේ PC එකේ POS terminal එක තෝරන්න.') }
    if (payTab === 'Cash' && (Number(received) || 0) + 0.005 < total)
      return setSaleErr('Received amount එක total එකට වඩා අඩුයි.')
    if (needsRx && !rxOk)
      return setSaleErr('Prescription medicines තියෙනවා. Prescription පරීක්ෂා කළා කියලා tick කරන්න.')

    setSaving(true)
    try {
      const { data } = await api.post('/sales', {
        terminal_id: terminal.id,
        items: cart.map((i) => ({
          batch_id: i.key, qty: i.qty, disc: Number(i.disc) || 0, disc_type: i.discType,
        })),
        bill_discount_percent: Number(discount) || 0,
        payment_method: payTab.toLowerCase(),
        payment_ref: payRef || null,
        received_amount: payTab === 'Cash' ? Number(received) || 0 : total,
        rx_verified: rxOk,
      })

      setLastSale(data)
      // Balance එක ඊළඟ item එක scan කරනකල් පෙන්වනවා
      setSettled({
        invoice: data.invoice_no,
        total: Number(data.total),
        received: Number(data.received_amount),
        change: Number(data.change_amount),
        method: data.payment_method,
      })
      if (autoReceipt) setReceipt(data)

      resetSale()
      setRestoreMsg('')
      clearDraftNow()
      catalog.reload().catch(() => {})                // stock අඩු වුණාට පස්සේ catalog refresh
      setTimeout(() => searchRef.current?.focus(), 50)
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setSaleErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Sale save වුණේ නැහැ.')
      if (ex.response?.status === 422) catalog.reload().catch(() => {})   // වෙන terminal එකකින් stock අඩු වෙලා ඇති
    } finally {
      setSaving(false)
    }
  }

  // ---- hold / resume ----
  function persist(list, counter) {
    setHeld(list); setHeldCounter(counter)
    saveHeld(list, counter)
  }
  const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  function holdSale() {
    if (!cart.length) return
    const no = heldCounter + 1
    persist([...held, { no, time: nowTime(), cart, discount }], no)
    resetSale(); setSettled(null); clearDraftNow()
  }
  function resumeBill(bill) {
    let list = held.filter((h) => h.no !== bill.no)
    let counter = heldCounter
    if (cart.length) {
      counter += 1
      list = [...list, { no: counter, time: nowTime(), cart, discount }]
    }
    persist(list, counter)
    setSettled(null)
    setCart(bill.cart); setDiscount(bill.discount); setReceived(''); setSaleErr('')
  }
  function deleteBill(bill) {
    if (!confirm(`Delete held bill ${billLabel(bill.no)}?`)) return
    persist(held.filter((h) => h.no !== bill.no), heldCounter)
  }

  // ---- prescription (DEMO: real AI පස්සේ) ----
  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setScanning(true); setScan(null); setVerified(false)
    try {
      const { data } = await api.get('/pos/products', { params: { q: '' } })
      const items = data.slice(0, 3).map((p) => ({
        p, b: p.batches[0], qty: Math.min(10, p.batches[0].qty_on_hand),
      }))
      if (!items.length) { alert('Stock එකේ products නැහැ.'); return }
      setScan({ image: URL.createObjectURL(file), items })
    } catch {
      alert('Scan failed.')
    } finally {
      setScanning(false)
    }
  }
  const setScanQty = (bid, qty) =>
    setScan((s) => ({
      ...s,
      items: s.items.map((i) => (i.b.id === bid ? { ...i, qty: Math.min(Math.max(1, qty), i.b.qty_on_hand) } : i)),
    }))
  const removeScanItem = (bid) => setScan((s) => ({ ...s, items: s.items.filter((i) => i.b.id !== bid) }))
  function applyScan() {
    scan.items.forEach((it) => addLine(it.p, it.b, it.qty))
    setReviewOpen(false); setScan(null); setVerified(false)
  }

  const heldSorted = [...held].sort((a, b) => a.no - b.no)
  const batchRows = results.flatMap((p) => p.batches.map((b, idx) => ({ p, b, idx, multi: p.batches.length > 1 })))

  return (
    <div className="p-4 space-y-4">
      {/* Header banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#08A65A] to-[#34D399] text-white p-4 flex items-center gap-4 flex-wrap">
        <ShoppingCart size={36} />
        <div className="mr-auto">
          <div className="text-2xl font-bold">Pharmacy POS</div>
          <div className="text-sm text-[#DCFCE7]">Fast • Smart • Reliable</div>
        </div>

        {/* Terminal */}
        <button
          onClick={() => (!terminal || can('inventory.location.edit')) && setPickTerminal(true)}
          title={terminal ? 'Terminal වෙනස් කරන්න (Admin ට විතරයි)' : 'Terminal තෝරන්න'}
          className="flex items-center gap-2 bg-white/15 hover:bg-white/25 rounded-xl px-4 py-2 text-sm font-semibold"
        >
          <Monitor size={18} /> {terminal ? terminal.name : 'Select terminal'}
        </button>

        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
        <button onClick={() => fileRef.current.click()}
          className="flex items-center gap-2 border-2 border-white/80 rounded-xl px-4 py-2 hover:bg-white/10">
          <FileUp />
          <div className="text-left leading-tight">
            <div className="font-semibold">Upload Prescription</div>
            <div className="text-xs">AI Scanner ✦</div>
          </div>
        </button>

        <button onClick={newSale}
          className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 rounded-xl px-5 py-3 font-semibold">
          <Plus size={18} /> New Sale
        </button>
        <button onClick={holdSale} disabled={!cart.length}
          className="flex items-center gap-2 bg-white text-blue-700 disabled:opacity-60 rounded-xl px-5 py-3 font-semibold">
          <Pause size={18} /> Hold
        </button>
      </div>

      {notice && <div className="bg-amber-50 text-amber-800 text-sm rounded-xl px-4 py-2">{notice}</div>}
      {restoreMsg && (
        <div className="bg-blue-50 text-blue-800 text-sm rounded-xl px-4 py-2 flex items-center gap-3">
          <span>{restoreMsg}</span>
          <button onClick={() => setRestoreMsg('')} className="ml-auto"><X size={16} /></button>
        </div>
      )}

      <div className="grid xl:grid-cols-3 gap-4">
        {/* LEFT: cart + payment */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border p-4">
            {/* Search */}
            <div className="relative flex gap-2">
              <div className="flex-1 flex items-center gap-2 border rounded-xl px-3 py-2">
                <Search size={18} className="text-slate-400" />
                <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onSearchEnter} autoFocus
                  placeholder="Search medicine by name or barcode (Enter = add)..." className="w-full outline-none" />
                {!catalog.ready && <span className="text-xs text-slate-400 whitespace-nowrap">loading catalog…</span>}
              </div>
              <button className="border rounded-xl px-3 text-blue-600"><Barcode /></button>

              {q.trim() && (
                <div className="absolute top-full left-0 right-14 mt-1 bg-white border rounded-xl shadow-lg z-10 max-h-80 overflow-y-auto">
                  {batchRows.length === 0 && (
                    <div className="px-4 py-3 text-sm text-slate-400">Stock එකේ කිසිවක් නැහැ.</div>
                  )}
                  {batchRows.map(({ p, b, idx, multi }) => {
                    const d = daysTo(b.expiry_date)
                    return (
                      <button key={b.id} onClick={() => { addLine(p, b); setQ(''); setServerResults([]) }}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2 hover:bg-blue-50 text-left border-b last:border-b-0">
                        <div>
                          <div className="font-medium">
                            {p.name} {p.strength}{' '}
                            <span className="text-xs text-slate-500">{p.dosage_form}</span>
                            {p.requires_prescription && (
                              <span className="ml-1 text-xs bg-amber-100 text-amber-800 rounded px-1.5">Rx</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            Batch {b.batch_no} · Exp {b.expiry_date}{' '}
                            <span className={d <= 90 ? 'text-amber-700 font-medium' : ''}>({d}d)</span>
                            {' '}· Stock {b.qty_on_hand}
                            {multi && idx === 0 && (
                              <span className="ml-2 bg-green-100 text-green-700 rounded px-1.5">FEFO</span>
                            )}
                          </div>
                        </div>
                        <div className="text-sm font-semibold whitespace-nowrap">{money(b.selling_price)}</div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Cart table */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {['#', 'Medicine', 'Batch', 'Expiry', 'Qty', 'Price', 'Disc', 'Amount', ''].map((h) => (
                      <th key={h} className="text-left p-3 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cart.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-10 text-center text-slate-400">
                        Search a medicine or scan a prescription to start.
                      </td>
                    </tr>
                  )}
                  {cart.map((i, idx) => {
                    const d = daysTo(i.expiry)
                    return (
                      <tr key={i.key} className="border-t">
                        <td className="p-3">{idx + 1}</td>
                        <td className="p-3">
                          <div className="font-medium">
                            {i.name} {i.strength}
                            {i.rx && <span className="ml-1 text-xs bg-amber-100 text-amber-800 rounded px-1.5">Rx</span>}
                          </div>
                          <div className="text-xs text-slate-500">{i.form}</div>
                        </td>
                        <td className="p-3">{i.batchNo}</td>
                        <td className="p-3">
                          <div>{i.expiry}</div>
                          {d <= 90 && <div className="text-xs text-amber-700">{d} days left</div>}
                        </td>
                        <td className="p-3">
                          <div className="inline-flex items-center border rounded-lg">
                            <button className="p-1.5" onClick={() => setQty(i.key, i.qty - 1)}><Minus size={14} /></button>
                            <input value={i.qty} onChange={(e) => setQty(i.key, Number(e.target.value) || 1)}
                              className="w-12 text-center outline-none" />
                            <button className="p-1.5" onClick={() => setQty(i.key, i.qty + 1)}><Plus size={14} /></button>
                          </div>
                          <div className="text-xs text-slate-400">stock {i.stock}</div>
                        </td>
                        <td className="p-3">{money(i.price)}</td>
                        <td className="p-3">
                          <div className="inline-flex items-center border rounded-lg overflow-hidden">
                            <input value={i.disc || ''} placeholder="0" disabled={!canDiscount}
                              onChange={(e) => setItemDisc(i.key, { disc: e.target.value })}
                              className="w-14 text-center outline-none p-1 disabled:bg-slate-100" />
                            <button type="button" disabled={!canDiscount}
                              onClick={() => setItemDisc(i.key, { discType: i.discType === '%' ? 'Rs' : '%' })}
                              className="px-2 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 disabled:opacity-50">
                              {i.discType}
                            </button>
                          </div>
                        </td>
                        <td className="p-3 font-medium">
                          {lineDisc(i) > 0 && (
                            <div className="text-xs text-slate-400 line-through">{money(lineGross(i))}</div>
                          )}
                          {money(lineNet(i))}
                        </td>
                        <td className="p-3">
                          <button onClick={() => remove(i.key)} className="text-red-500"><Trash2 size={16} /></button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Payment */}
            <div className="bg-white rounded-2xl border p-4">
              {/* ඉවර වුණ bill එකේ Balance: ඊළඟ item එක scan කරනකල් */}
              {settled && !cart.length && (
                <div className="mb-3 rounded-xl border-2 border-green-500 bg-green-50 p-3">
                  <div className="flex items-center justify-between text-sm text-green-800">
                    <span className="font-semibold">✓ {settled.invoice}</span>
                    <button onClick={() => lastSale && setReceipt(lastSale)} className="underline">
                      Print / view receipt
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center mt-2">
                    <div>
                      <div className="text-xs text-slate-500">Total</div>
                      <div className="font-bold">{money(settled.total)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Received</div>
                      <div className="font-bold">{money(settled.received)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Balance</div>
                      <div className="text-2xl font-extrabold text-green-700">{money(settled.change)}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-1 mb-3">
                {[['Cash', Banknote], ['Card', CreditCard], ['Bank', Landmark], ['Other', MoreHorizontal]].map(([n, Icon]) => (
                  <button key={n} onClick={() => setPayTab(n)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm ${
                      payTab === n ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600'}`}>
                    <Icon size={16} /> {n}
                  </button>
                ))}
              </div>

              {payTab === 'Cash' ? (
                <>
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-slate-600">Received Amount</label>
                    <button type="button" onClick={() => setReceived(total.toFixed(2))}
                      className="text-xs text-blue-600">Exact</button>
                  </div>
                  <input value={received} onChange={(e) => setReceived(e.target.value)} placeholder="0.00"
                    className="w-full border rounded-xl p-2 text-right text-xl font-semibold mb-3" />
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Change</span>
                    <span className="bg-green-100 text-green-800 font-bold rounded-lg px-4 py-2 text-lg">{money(change)}</span>
                  </div>
                </>
              ) : (
                <>
                  <label className="text-sm text-slate-600">
                    {payTab === 'Card' ? 'Card slip / last 4 digits' : payTab === 'Bank' ? 'Transfer reference' : 'Reference'} (optional)
                  </label>
                  <input value={payRef} onChange={(e) => setPayRef(e.target.value)}
                    className="w-full border rounded-xl p-2 mb-3" />
                  <div className="text-sm text-slate-500">
                    Total amount එක {payTab} මගින් ලැබෙනවා: <b>{money(total)}</b>
                  </div>
                </>
              )}

              {saleErr && <div className="mt-3 bg-red-50 text-red-700 text-sm rounded-lg p-2">{saleErr}</div>}

              <div className="flex gap-2 mt-4">
                <button onClick={completeSale} disabled={saving || !cart.length}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#08A65A] hover:bg-blue-800 disabled:bg-slate-300 text-white rounded-xl py-3 font-semibold">
                  <Check /> {saving ? 'Saving...' : 'Complete Sale'}
                </button>
                <button onClick={() => lastSale && setReceipt(lastSale)} disabled={!lastSale}
                  title="Last receipt" className="border rounded-xl px-4 disabled:opacity-40"><Printer /></button>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-500 mt-3 cursor-pointer">
                <input type="checkbox" checked={autoReceipt}
                  onChange={(e) => {
                    setAutoReceipt(e.target.checked)
                    localStorage.setItem('pos_auto_receipt', e.target.checked ? '1' : '0')
                  }} />
                Sale එකෙන් පස්සේ receipt එක ඉබේම open කරන්න
              </label>
            </div>

            {/* Totals */}
            <div className="bg-white rounded-2xl border p-4">
              <div className="flex justify-between font-semibold text-lg mb-3">
                <span>Total Items :</span><span>{cart.length}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span>Subtotal</span><span className="font-semibold">{money(gross)}</span>
              </div>
              <div className="flex justify-between mb-2 text-sm text-slate-600">
                <span>Item Discounts</span><span>- {money(itemDiscTotal)}</span>
              </div>
              <div className="flex items-center justify-between mb-4">
                <span>Bill Discount</span>
                <div className="flex items-center gap-2">
                  <input value={discount} disabled={!canDiscount} onChange={(e) => setDiscount(e.target.value)}
                    className="w-14 border rounded-lg p-1 text-center disabled:bg-slate-100" />
                  <span>%</span>
                  <span className="font-semibold w-24 text-right">{money(discAmt)}</span>
                </div>
              </div>

              {needsRx && (
                <label className="flex items-start gap-2 text-sm bg-amber-50 text-amber-900 rounded-lg p-2 mb-3 cursor-pointer">
                  <input type="checkbox" checked={rxOk} onChange={(e) => setRxOk(e.target.checked)} className="mt-1" />
                  Rx medicines තියෙනවා: Prescription පරීක්ෂා කළා.
                </label>
              )}

              <div className="bg-[#08A65A] text-white rounded-xl p-4">
                <div className="text-sm">Total Amount</div>
                <div className="text-3xl font-bold text-center">{money(total)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: AI scanner + Held bills */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border overflow-hidden">
            <div className="bg-[#16B86A] text-white px-4 py-2.5 font-semibold flex items-center gap-2">
              ✦ AI Prescription Scanner
            </div>
            <div className="p-4">
              {!scanning && !scan && (
                <button onClick={() => fileRef.current.click()}
                  className="w-full border-2 border-dashed border-blue-300 rounded-xl py-10 text-blue-600 flex flex-col items-center gap-2 hover:bg-blue-50">
                  <ScanLine size={32} /> Upload or capture a prescription
                </button>
              )}
              {scanning && <div className="py-10 text-center text-blue-600 animate-pulse">Scanning prescription...</div>}
              {scan && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-green-700 font-semibold">
                    <Check className="bg-green-100 rounded-full p-1" />
                    Prescription Scanned! {scan.items.length} medicines found
                  </div>
                  <ul className="text-sm space-y-1">
                    {scan.items.map((it) => (
                      <li key={it.b.id}>✔ {it.p.name} {it.p.strength} — {it.qty} {it.p.dosage_form}s</li>
                    ))}
                  </ul>
                  <div className="text-xs bg-slate-100 text-slate-600 rounded-lg p-2">
                    Demo result: real AI (Claude vision) ඊළඟ step එකේදී සම්බන්ධ කරනවා.
                  </div>
                  <div className="text-xs bg-amber-50 text-amber-800 rounded-lg p-2">
                    AI result එක verify කරන්න කලින් POS එකට add කරන්න බැහැ.
                  </div>
                  <button onClick={() => { setVerified(false); setReviewOpen(true) }}
                    className="w-full flex items-center justify-center gap-2 bg-[#08A65A] text-white rounded-xl py-2.5 font-semibold">
                    <Eye size={18} /> Review & Verify
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border overflow-hidden">
            <div className="bg-slate-700 text-white px-4 py-2.5 font-semibold flex items-center gap-2">
              <ClipboardList size={18} /> Held Bills
              <span className="ml-auto bg-white/20 rounded-full px-2 text-sm">{held.length}</span>
            </div>
            {heldSorted.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-400">No held bills.</div>
            ) : (
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>{['Bill No', 'Time', 'Items', 'Total', ''].map((h) => (
                      <th key={h} className="text-left p-2.5 font-semibold">{h}</th>))}</tr>
                  </thead>
                  <tbody>
                    {heldSorted.map((b) => (
                      <tr key={b.no} className="border-t">
                        <td className="p-2.5 font-semibold text-blue-700">{billLabel(b.no)}</td>
                        <td className="p-2.5">{b.time}</td>
                        <td className="p-2.5">{b.cart.length}</td>
                        <td className="p-2.5 font-medium">{money(billTotal(b.cart, b.discount))}</td>
                        <td className="p-2.5">
                          <div className="flex items-center gap-2 justify-end">
                            <button onClick={() => resumeBill(b)}
                              className="flex items-center gap-1 bg-[#0DBF70] hover:bg-[#08A65A] text-white rounded-lg px-2 py-1 text-xs">
                              <Play size={12} /> Resume
                            </button>
                            <button onClick={() => deleteBill(b)} className="text-red-500"><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Terminal picker */}
      {pickTerminal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">මේ PC එක කුමන POS terminal එකද?</h3>
              {terminal && <button onClick={() => setPickTerminal(false)}><X /></button>}
            </div>
            <div className="p-4 space-y-2">
              {terminals.length === 0 && <div className="text-slate-500 text-sm">Terminals නැහැ.</div>}
              {terminals.map((t) => (
                <button key={t.id} onClick={() => chooseTerminal(t)}
                  className={`w-full flex items-center gap-3 border rounded-xl px-4 py-3 text-left hover:bg-blue-50 ${
                    terminal?.id === t.id ? 'border-blue-500 bg-blue-50' : ''}`}>
                  <Monitor size={20} className="text-blue-600" />
                  <div>
                    <div className="font-semibold">{t.name}</div>
                    <div className="text-xs text-slate-500">Bills: ...-{t.code}-000001</div>
                  </div>
                </button>
              ))}
              <div className="text-xs text-slate-500 pt-2">
                මේ තෝරන්නේ <b>PC එකට</b> (cashier ට නෙවෙයි). මේ computer එකේ මතක තියාගන්නවා. Cashier වෙනස් වුණත් terminal එක එහෙමම තියෙනවා.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt */}
      {receipt && <Receipt sale={receipt} onClose={() => setReceipt(null)} />}

      {/* Verification modal */}
      {reviewOpen && scan && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-bold text-lg">Verify Prescription</h3>
              <button onClick={() => setReviewOpen(false)}><X /></button>
            </div>
            <div className="grid md:grid-cols-2 gap-4 p-4">
              <img src={scan.image} alt="prescription" className="w-full rounded-xl border object-contain max-h-96" />
              <div className="space-y-3">
                {scan.items.map((it) => (
                  <div key={it.b.id} className="border rounded-xl p-3 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="font-medium">{it.p.name} {it.p.strength}</div>
                      <div className="text-xs text-slate-500">
                        {it.p.dosage_form} · Batch {it.b.batch_no} · Exp {it.b.expiry_date} · {money(it.b.selling_price)}
                      </div>
                    </div>
                    <input type="number" value={it.qty} onChange={(e) => setScanQty(it.b.id, Number(e.target.value))}
                      className="w-16 border rounded-lg p-1 text-center" />
                    <button onClick={() => removeScanItem(it.b.id)} className="text-red-500"><Trash2 size={16} /></button>
                  </div>
                ))}
                <label className="flex items-start gap-2 text-sm bg-slate-50 rounded-lg p-3 cursor-pointer">
                  <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="mt-1" />
                  මම prescription image එක සමඟ medicines සහ quantities පරීක්ෂා කළා.
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button onClick={() => setReviewOpen(false)} className="px-4 py-2 rounded-lg">Cancel</button>
              <button disabled={!verified || !scan.items.length} onClick={applyScan}
                className="bg-[#08A65A] disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                Add to POS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}