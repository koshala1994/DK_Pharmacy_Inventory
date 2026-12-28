import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../store/auth'

export default function CompanyProfile() {
  const can = useAuth((s) => s.can)
  const canEdit = can('settings.company.edit')

  const [form, setForm] = useState({ name: '', contact_no: '', email: '', address: '' })
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/settings/company')
      .then((r) => setForm({ name: r.data.name || '', contact_no: r.data.contact_no || '', email: r.data.email || '', address: r.data.address || '' }))
      .catch((ex) => setMsg(ex.response?.data?.message || 'Load වුණේ නැහැ.'))
  }, [])

  const set = (k) => (e) => { setOk(false); setForm({ ...form, [k]: e.target.value }) }
  const err = (k) => errors[k]?.[0]
  const input = 'w-full border rounded-lg p-2 mt-1 disabled:bg-slate-100'

  async function save(e) {
    e.preventDefault()
    setErrors({}); setMsg(''); setOk(false); setBusy(true)
    try {
      await api.put('/settings/company', form)
      setOk(true)
    } catch (ex) {
      setErrors(ex.response?.data?.errors || {})
      if (!ex.response?.data?.errors) setMsg(ex.response?.data?.message || 'Save වුණේ නැහැ.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="p-6 max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-blue-950">Company Profile</h1>
        <p className="text-sm text-slate-500">
          Support chat එකේ company name සහ contact no මෙතනින් ගන්නවා. Support එකේ locations ගන්නේ Warehouses → Locations වලින්.
        </p>
      </div>

      <form onSubmit={save} className="bg-white rounded-2xl border p-4 space-y-3 text-sm">
        <label className="block">Company name *
          <input className={input} value={form.name} onChange={set('name')} disabled={!canEdit} />
          {err('name') && <span className="text-red-600 text-xs">{err('name')}</span>}
        </label>
        <label className="block">Contact no *
          <input className={input} value={form.contact_no} onChange={set('contact_no')} disabled={!canEdit} />
          {err('contact_no') && <span className="text-red-600 text-xs">{err('contact_no')}</span>}
        </label>
        <label className="block">Email
          <input className={input} value={form.email} onChange={set('email')} disabled={!canEdit} />
          {err('email') && <span className="text-red-600 text-xs">{err('email')}</span>}
        </label>
        <label className="block">Address
          <input className={input} value={form.address} onChange={set('address')} disabled={!canEdit} />
        </label>

        {msg && <div className="bg-red-50 text-red-700 rounded-lg p-2">{msg}</div>}
        {ok && <div className="bg-green-50 text-green-700 rounded-lg p-2">Saved.</div>}

        {canEdit && (
          <button disabled={busy}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl px-5 py-2 font-semibold">
            <Save size={16} /> {busy ? 'Saving...' : 'Save'}
          </button>
        )}
      </form>
    </div>
  )
}