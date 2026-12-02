import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'

export default function Login() {
  const login = useAuth((s) => s.login)
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.errors?.email?.[0] || 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <form onSubmit={submit} className="bg-white w-96 p-8 rounded-2xl shadow space-y-4">
        <h1 className="text-2xl font-bold text-blue-900">DK Pharmacy ERP</h1>
        <p className="text-slate-500 text-sm">Sign in to continue</p>
        {error && <div className="bg-red-50 text-red-700 text-sm p-2 rounded">{error}</div>}
        <input className="w-full border rounded-lg p-2" placeholder="Email or username"
               value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full border rounded-lg p-2" type="password" placeholder="Password"
               value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-2 font-medium">
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}