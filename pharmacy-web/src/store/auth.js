import { create } from 'zustand'
import api from '../api/client'
import { useBranch } from './branch'

// Login / refresh වුණාම branch එක ඉබේම තෝරනවා (පිටුව load වෙද්දී requests වලට X-Branch-Id header එක තියෙන්න)
function ensureBranch(user) {
  const ids = (user?.branches || []).map((b) => b.id)
  if (!ids.length) return
  const saved = Number(localStorage.getItem('branchId'))
  if (ids.includes(saved)) return
  const next = ids.includes(user.default_branch_id) ? user.default_branch_id : ids[0]
  localStorage.setItem('branchId', String(next))
  useBranch.setState({ branchId: next })
}

export const useAuth = create((set, get) => ({
  user: null,
  loading: true,

  async login(email, password) {
    const { data } = await api.post('/login', { email, password })
    localStorage.setItem('token', data.token)
    ensureBranch(data.user)
    set({ user: data.user })
  },

  async fetchMe() {
    if (!localStorage.getItem('token')) return set({ user: null, loading: false })
    try {
      const { data } = await api.get('/me')
      ensureBranch(data)
      set({ user: data, loading: false })
    } catch (ex) {
      // network blip එකකදී user ව logout කරන්න එපා
      if (ex.response?.status === 401) set({ user: null, loading: false })
      else set({ loading: false })
    }
  },

  async logout() {
    try { await api.post('/logout') } catch {}
    localStorage.removeItem('token')
    set({ user: null })
  },

  // can('pos.sale.discount')  /  can(['a.b.c', 'd.e.f']) = any of them
  can(perm) {
    const u = get().user
    if (!u) return false
    if (u.is_admin) return true
    const list = Array.isArray(perm) ? perm : [perm]
    return list.some((p) => u.permissions.includes(p))
  },
}))