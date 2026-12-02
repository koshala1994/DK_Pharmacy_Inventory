import { useEffect, useState } from 'react'
import { Pencil, Trash2, Check, X } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

export default function Strengths() {
  const can = useAuth((s) => s.can)
  const [rows, setRows] = useState([])
  const [name, setName] = useState('')
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')
  const [msg, setMsg] = useState('')

  const load = () =>
    api.get('/strengths').then((r) =>
      setRows([...r.data].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))))
  useEffect(() => { load() }, [])

  const fail = (e) => setMsg(e.response?.data?.errors?.name?.[0] || e.response?.data?.message || 'Error')

  async function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    try { await api.post('/strengths', { name }); setName(''); setMsg(''); load() } catch (ex) { fail(ex) }
  }
  async function save(s) {
    try { await api.put(`/strengths/${s.id}`, { name: editName }); setEditId(null); setMsg(''); load() } catch (ex) { fail(ex) }
  }
  async function remove(s) {
    if (!confirm(`Delete "${s.name}"?`)) return
    try { await api.delete(`/strengths/${s.id}`); setMsg(''); load() } catch (ex) { fail(ex) }
  }

  return (
    <div className="p-6 max-w-xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Strengths</h1>
        <p className="text-sm text-slate-500">500mg, 50mg, 1l, 25ml වගේ ඒවා. Product form එකේ dropdown එකේ පෙනෙනවා.</p>
      </div>

      {can('products.product.create') && (
        <form onSubmit={add} className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 500mg, 1l"
                 className="flex-1 border rounded-xl px-3 py-2" />
          <button className="bg-[#0DBF70] text-white rounded-xl px-5 font-semibold">Add</button>
        </form>
      )}
      {msg && <div className="text-sm text-red-600">{msg}</div>}

      <div className="bg-white rounded-2xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr><th className="text-left p-3">Strength</th><th className="text-left p-3">Used by</th><th /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={3} className="p-8 text-center text-slate-400">No strengths.</td></tr>}
            {rows.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-3">
                  {editId === s.id
                    ? <input value={editName} onChange={(e) => setEditName(e.target.value)} className="border rounded-lg px-2 py-1" />
                    : <span className="font-medium">{s.name}</span>}
                </td>
                <td className="p-3 text-slate-500">{s.used} products</td>
                <td className="p-3">
                  <div className="flex gap-3 justify-end">
                    {editId === s.id ? (
                      <>
                        <button onClick={() => save(s)} className="text-green-600"><Check size={16} /></button>
                        <button onClick={() => setEditId(null)}><X size={16} /></button>
                      </>
                    ) : (
                      <>
                        {can('products.product.edit') && (
                          <button onClick={() => { setEditId(s.id); setEditName(s.name) }} className="text-blue-600"><Pencil size={16} /></button>)}
                        {can('products.product.delete') && (
                          <button onClick={() => remove(s)} className="text-red-500"><Trash2 size={16} /></button>)}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}