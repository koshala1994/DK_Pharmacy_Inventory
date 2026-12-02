import { useEffect, useState } from 'react'
import { Pencil, Trash2, Check, X } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

export default function Categories() {
  const can = useAuth((s) => s.can)
  const [rows, setRows] = useState([])
  const [name, setName] = useState('')
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')
  const [msg, setMsg] = useState('')

  const load = () => api.get('/categories').then((r) => setRows(r.data))
  useEffect(() => { load() }, [])

  const fail = (e) => setMsg(e.response?.data?.errors?.name?.[0] || e.response?.data?.message || 'Error')

  async function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    try { await api.post('/categories', { name }); setName(''); setMsg(''); load() } catch (ex) { fail(ex) }
  }
  async function save(c) {
    try { await api.put(`/categories/${c.id}`, { name: editName, is_active: c.is_active }); setEditId(null); setMsg(''); load() }
    catch (ex) { fail(ex) }
  }
  async function toggle(c) {
    try { await api.put(`/categories/${c.id}`, { name: c.name, is_active: !c.is_active }); load() } catch (ex) { fail(ex) }
  }
  async function remove(c) {
    if (!confirm(`Delete "${c.name}"?`)) return
    try { await api.delete(`/categories/${c.id}`); setMsg(''); load() } catch (ex) { fail(ex) }
  }

  return (
    <div className="p-6 max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-blue-950">Categories</h1>

      {can('products.category.create') && (
        <form onSubmit={add} className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name"
                 className="flex-1 border rounded-xl px-3 py-2" />
          <button className="bg-[#0DBF70] text-white rounded-xl px-5 font-semibold">Add</button>
        </form>
      )}
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Products</th>
              <th className="text-left p-3">Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3">
                  {editId === c.id
                    ? <input value={editName} onChange={(e) => setEditName(e.target.value)} className="border rounded-lg px-2 py-1" />
                    : c.name}
                </td>
                <td className="p-3">{c.products_count}</td>
                <td className="p-3">
                  <button disabled={!can('products.category.edit')} onClick={() => toggle(c)}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      c.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'}`}>
                    {c.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="p-3">
                  <div className="flex gap-3 justify-end">
                    {editId === c.id ? (
                      <>
                        <button onClick={() => save(c)} className="text-green-600"><Check size={16} /></button>
                        <button onClick={() => setEditId(null)}><X size={16} /></button>
                      </>
                    ) : (
                      <>
                        {can('products.category.edit') && (
                          <button onClick={() => { setEditId(c.id); setEditName(c.name) }} className="text-blue-600"><Pencil size={16} /></button>
                        )}
                        {can('products.category.delete') && (
                          <button onClick={() => remove(c)} className="text-red-500"><Trash2 size={16} /></button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-400">No categories.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}