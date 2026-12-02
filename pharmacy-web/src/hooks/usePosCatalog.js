import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/client'

const todayStr = () => new Date().toLocaleDateString('en-CA')

// Stock තියෙන products ටික browser memory එකට අරන් instant search (delay නැහැ)
export default function usePosCatalog(branchId) {
  const store = useRef({ list: [], barcodes: new Map(), batches: new Map() })
  const version = useRef(null)
  const loadedAt = useRef(0)
  const [ready, setReady] = useState(false)
  const [rev, setRev] = useState(0)

  const load = useCallback(async () => {
    const { data } = await api.get('/pos/catalog')

    const list = data.products.map((p) => ({
      p,
      name: p.name.toLowerCase(),
      hay: [p.name, p.strength, p.generic_name, p.code, p.barcode].filter(Boolean).join(' ').toLowerCase(),
    }))
    const barcodes = new Map()
    const batches = new Map()
    data.products.forEach((p) => {
      if (p.barcode) barcodes.set(String(p.barcode).toLowerCase(), p)
      p.batches.forEach((b) => batches.set(b.id, p))
    })

    store.current = { list, barcodes, batches }
    version.current = data.version
    loadedAt.current = Date.now()
    setReady(true)
    setRev((r) => r + 1)
  }, [])

  useEffect(() => {
    if (!branchId) return
    setReady(false)
    load().catch(() => {})

    // තත්පර 20කට සැරයක් version බලනවා. වෙනස් නම් හෝ තත්පර 90ක් පරණ නම් refresh
    const t = setInterval(async () => {
      try {
        const { data } = await api.get('/pos/catalog/version')
        if (data.version !== version.current || Date.now() - loadedAt.current > 90000) await load()
      } catch { /* network blip */ }
    }, 20000)

    return () => clearInterval(t)
  }, [branchId, load])

  // expire වුණු / හිස් batches අයින් කරලා
  const valid = (p, today) => {
    const batches = p.batches.filter((b) => b.expiry_date >= today && b.qty_on_hand > 0)
    return batches.length ? { ...p, batches } : null
  }

  const search = useCallback((q, limit = 20) => {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!tokens.length) return []
    const today = todayStr()
    const hits = []

    for (const it of store.current.list) {
      if (!tokens.every((t) => it.hay.includes(t))) continue
      const p = valid(it.p, today)
      if (!p) continue
      hits.push({ p, rank: it.name.startsWith(tokens[0]) ? 0 : it.name.includes(tokens[0]) ? 1 : 2 })
    }

    hits.sort((a, b) => a.rank - b.rank || a.p.name.localeCompare(b.p.name))
    return hits.slice(0, limit).map((h) => h.p)
  }, [])

  const findBarcode = useCallback((code) => {
    const p = store.current.barcodes.get(String(code).toLowerCase())
    return p ? valid(p, todayStr()) : null
  }, [])

  // batch id එකෙන් {p, b} (draft restore කරද්දී): දැන් stock තියෙන, expire නොවුණු batch එකක් නම් විතරයි
  const findBatch = useCallback((id) => {
    const p = store.current.batches.get(Number(id))
    if (!p) return null
    const b = p.batches.find((x) => x.id === Number(id))
    return b && b.expiry_date >= todayStr() && b.qty_on_hand > 0 ? { p, b } : null
  }, [])

  return { ready, rev, search, findBarcode, findBatch, reload: load }
}