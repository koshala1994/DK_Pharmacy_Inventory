import { create } from 'zustand'

export const useBranch = create((set) => ({
  branchId: Number(localStorage.getItem('branchId')) || null,
  setBranch(id) {
    localStorage.setItem('branchId', id)
    set({ branchId: id })
  },
}))