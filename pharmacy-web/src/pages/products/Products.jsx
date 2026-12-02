import { useEffect, useState } from 'react'
import { Plus, Search, Pencil, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

const FORMS = ['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Injection', 'Cream', 'Ointment', 'Drops', 'Inhaler', 'Powder', 'Other']
const UNITS = ['pcs', 'strip', 'box', 'bottle', 'tube', 'vial', 'sachet']
const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)

const EMPTY = {
  name: '', generic_name: '', strength: '', dosage_form: 'Tablet', unit: 'pcs',
  category_id: '', manufacturer: '', barcode: '', cost_price: '', selling_price: '',
  reorder_level: 0, rack: '', requires_prescription: false, is_controlled: false,
  is_active: true, notes: '',
}

export default function Products() {
  const can = useAuth((s) => s.can)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState(null) // null | {product: obj|null}
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data)).catch(() => {})
  }, [])

  async function load() {
    setLoading(true)
    try {
      const { data } = await api.get('/products', {
        params: { search, category_id: categoryId || undefined, status: status || undefined, page },
      })
      setRows(data.data)
      setMeta({ current_page: data.current_page, last_page: data.last_page, total: data.total })
    } finally {
      setLoading(false)
    }
  }

  // search type කරද්දී 300ms delay එකක්
  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [search, categoryId, status, page])

  const resetPage = (fn) => (e) => { fn(e.target.value); setPage(1) }

  async function remove(p) {
    if (!confirm(`Delete "${p.name}"?`)) return
    try {
      await api.delete(`/products/${p.id}`)
      setMsg('Deleted')
      load()
    } catch (e) {
      setMsg(e.response?.data?.message || 'Error')
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold text-blue-950">Products</h1>
          <p className="text-sm text-slate-500">{meta.total} products</p>
        </div>
        {can('products.product.create') && (
          <button onClick={() => setModal({ product: null })}
            className="flex items-center gap-2 bg-[#0DBF70] hover:bg-[#08A65A] text-white rounded-xl px-4 py-2 font-semibold">
            <Plus size={18} /> New Product
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border p-3 flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[220px] flex items-center gap-2 border rounded-xl px-3 py-2">
          <Search size={18} className="text-slate-400" />
          <input value={search} onChange={resetPage(setSearch)} placeholder="Search name, generic, barcode, code..."
                 className="w-full outline-none" />
        </div>
        <select value={categoryId} onChange={resetPage(setCategoryId)} className="border rounded-xl px-3 py-2">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={resetPage(setStatus)} className="border rounded-xl px-3 py-2">
          <option value="">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {msg && <div className="text-sm text-slate-600">{msg}</div>}

      {/* Table */}
      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {['Code', 'Medicine', 'Category', 'Form', 'Barcode', 'Cost', 'Selling', 'Reorder', 'Status', ''].map((h) => (
                <th key={h} className="text-left p-3 font-semibold whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 && (
              <tr><td colSpan={10} className="p-10 text-center text-slate-400">Loading...</td></tr>
            )}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={10} className="p-10 text-center text-slate-400">No products found.</td></tr>
            )}
            {rows.map((p) => (
              <tr key={p.id} className="border-t hover:bg-slate-50">
                <td className="p-3 text-slate-500">{p.code}</td>
                <td className="p-3">
                  <div className="font-medium">
                    {p.name} {p.strength && <span className="text-slate-500">{p.strength}</span>}
                  </div>
                  <div className="text-xs text-slate-500 flex gap-2">
                    {p.generic_name}
                    {p.requires_prescription && <span className="bg-amber-100 text-amber-800 rounded px-1.5">Rx</span>}
                    {p.is_controlled && <span className="bg-red-100 text-red-700 rounded px-1.5">Controlled</span>}
                  </div>
                </td>
                <td className="p-3">{p.category?.name || '-'}</td>
                <td className="p-3">{p.dosage_form}</td>
                <td className="p-3">{p.barcode || '-'}</td>
                <td className="p-3">{money(p.cost_price)}</td>
                <td className="p-3 font-medium">{money(p.selling_price)}</td>
                <td className="p-3">{p.reorder_level}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    p.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {p.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-3 justify-end">
                    {can('products.product.edit') && (
                      <button onClick={() => setModal({ product: p })} className="text-blue-600"><Pencil size={16} /></button>
                    )}
                    {can('products.product.delete') && (
                      <button onClick={() => remove(p)} className="text-red-500"><Trash2 size={16} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-end gap-3 text-sm">
        <span className="text-slate-500">Page {meta.current_page} of {meta.last_page}</span>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}
                className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronLeft size={16} /></button>
        <button disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}
                className="border rounded-lg p-1.5 disabled:opacity-40"><ChevronRight size={16} /></button>
      </div>

      {modal && (
        <ProductForm
          product={modal.product}
          categories={categories}
          canPrice={!modal.product || can('products.product.price_edit')}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); setMsg('Saved'); load() }}
        />
      )}
    </div>
  )
}

function Field({ label, error, children, className = '' }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="text-slate-600">{label}</span>
      {children}
      {error && <span className="text-red-600 text-xs">{error}</span>}
    </label>
  )
}

function StrengthField({ value, onChange, error }) {
  const [list, setList] = useState([])
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/strengths').then((r) => setList(r.data.map((s) => s.name))).catch(() => {})
  }, [])

  const options = [...new Set([...(value && !list.includes(value) ? [value] : []), ...list])]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

  async function add() {
    const n = name.trim()
    if (!n) return
    try {
      const { data } = await api.post('/strengths', { name: n })
      setList((l) => [...l, data.name])
      onChange(data.name)
      setName(''); setAdding(false); setErr('')
    } catch (ex) {
      setErr(ex.response?.data?.errors?.name?.[0] || ex.response?.data?.message || 'Error')
    }
  }

  const box = 'w-full border rounded-lg p-2 mt-1'

  return (
    <div className="text-sm">
      <span className="text-slate-600">Strength</span>
      {adding ? (
        <div className="flex gap-1 mt-1">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
            placeholder="e.g. 500mg, 1l" className="flex-1 border rounded-lg p-2 min-w-0" />
          <button type="button" onClick={add} className="bg-blue-600 text-white rounded-lg px-3">Add</button>
          <button type="button" onClick={() => { setAdding(false); setErr('') }} className="px-2">✕</button>
        </div>
      ) : (
        <select className={box} value={value || ''}
          onChange={(e) => (e.target.value === '__new__' ? setAdding(true) : onChange(e.target.value))}>
          <option value="">-</option>
          {options.map((s) => <option key={s} value={s}>{s}</option>)}
          <option value="__new__">+ Add new strength...</option>
        </select>
      )}
      {(err || error) && <span className="text-red-600 text-xs">{err || error}</span>}
    </div>
  )
}

function ProductForm({ product, categories, canPrice, onClose, onSaved }) {
  const [f, setF] = useState(
    product
      ? { ...EMPTY, ...product, category_id: product.category_id || '', barcode: product.barcode || '',
          generic_name: product.generic_name || '', strength: product.strength || '',
          manufacturer: product.manufacturer || '', rack: product.rack || '', notes: product.notes || '' }
      : EMPTY
  )
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const set = (k) => (e) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const err = (k) => errors[k]?.[0]

  const margin = Number(f.selling_price) > 0
    ? (((Number(f.selling_price) - Number(f.cost_price || 0)) / Number(f.selling_price)) * 100).toFixed(1)
    : null

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErrors({}); setError('')
    const payload = { ...f, category_id: f.category_id || null, barcode: f.barcode || null, strength: f.strength || null }
    try {
      if (product) await api.put(`/products/${product.id}`, payload)
      else await api.post('/products', payload)
      onSaved()
    } catch (ex) {
      if (ex.response?.status === 422) {
        setErrors(ex.response.data.errors || {})
        setError(ex.response.data.message || 'Please fix the errors.')
      } else {
        setError(ex.response?.data?.message || 'Something went wrong.')
      }
    } finally {
      setBusy(false)
    }
  }

  const input = 'w-full border rounded-lg p-2 mt-1 disabled:bg-slate-100'

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
          <h3 className="font-bold text-lg">{product ? 'Edit Product' : 'New Product'}</h3>
          <button type="button" onClick={onClose}><X /></button>
        </div>

        <div className="p-4 grid md:grid-cols-3 gap-4">
          {error && <div className="md:col-span-3 bg-red-50 text-red-700 text-sm p-2 rounded">{error}</div>}

          <Field label="Medicine name *" error={err('name')} className="md:col-span-2">
            <input className={input} value={f.name} onChange={set('name')} autoFocus />
          </Field>
          <StrengthField value={f.strength} error={err('strength')}
            onChange={(v) => setF((s) => ({ ...s, strength: v }))} />

          <Field label="Generic name" error={err('generic_name')} className="md:col-span-2">
            <input className={input} value={f.generic_name} onChange={set('generic_name')} placeholder="Paracetamol" />
          </Field>
          <Field label="Barcode" error={err('barcode')}>
            <input className={input} value={f.barcode} onChange={set('barcode')} />
          </Field>

          <Field label="Category" error={err('category_id')}>
            <select className={input} value={f.category_id} onChange={set('category_id')}>
              <option value="">-</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Dosage form *" error={err('dosage_form')}>
            <select className={input} value={f.dosage_form} onChange={set('dosage_form')}>
              {FORMS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Field>
          <Field label="Unit *" error={err('unit')}>
            <select className={input} value={f.unit} onChange={set('unit')}>
              {UNITS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </Field>

          <Field label="Manufacturer" error={err('manufacturer')} className="md:col-span-2">
            <input className={input} value={f.manufacturer} onChange={set('manufacturer')} />
          </Field>
          <Field label="Rack / Location" error={err('rack')}>
            <input className={input} value={f.rack} onChange={set('rack')} />
          </Field>

          <Field label="Cost price (Rs) *" error={err('cost_price')}>
            <input type="number" step="0.01" min="0" className={input} disabled={!canPrice}
                   value={f.cost_price} onChange={set('cost_price')} />
          </Field>
          <Field label="Selling price (Rs) *" error={err('selling_price')}>
            <input type="number" step="0.01" min="0" className={input} disabled={!canPrice}
                   value={f.selling_price} onChange={set('selling_price')} />
          </Field>
          <Field label="Reorder level" error={err('reorder_level')}>
            <input type="number" min="0" className={input} value={f.reorder_level} onChange={set('reorder_level')} />
          </Field>

          {margin !== null && (
            <div className="md:col-span-3 text-sm text-slate-600">
              Margin: <span className={Number(margin) < 0 ? 'text-red-600 font-semibold' : 'font-semibold'}>{margin}%</span>
              {Number(margin) < 0 && ' (selling price එක cost එකට වඩා අඩුයි)'}
            </div>
          )}

          <Field label="Notes" error={err('notes')} className="md:col-span-3">
            <textarea rows={2} className={input} value={f.notes} onChange={set('notes')} />
          </Field>

          <div className="md:col-span-3 flex gap-6 flex-wrap text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={f.requires_prescription} onChange={set('requires_prescription')} />
              Prescription required (Rx)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={f.is_controlled} onChange={set('is_controlled')} />
              Controlled drug
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={f.is_active} onChange={set('is_active')} />
              Active
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t sticky bottom-0 bg-white">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg">Cancel</button>
          <button disabled={busy} className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}