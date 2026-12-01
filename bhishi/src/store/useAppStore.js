/**
 * src/store/useAppStore.js
 * Global state via Zustand
 */
import { create } from 'zustand'

const useAppStore = create((set, get) => ({
  // ── Modals ───────────────────────────────────────────
  createModalOpen: false,
  loginModalOpen:  false,
  openCreateModal: () => set({ createModalOpen: true }),
  closeCreateModal:() => set({ createModalOpen: false }),
  openLoginModal:  () => set({ loginModalOpen: true }),
  closeLoginModal: () => set({ loginModalOpen: false }),

  // ── Current session ───────────────────────────────────
  // viewer = the member this device is signed in as (null = locked out)
  currentGroup: null,
  viewer:       null,
  setGroup: (group, viewer = null) =>
    set({ currentGroup: group, viewer }),
  refreshGroup: (group) =>
    set({ currentGroup: group }),

  // ── Toast notifications ───────────────────────────────
  toasts: [],
  toast: (message, type = '') => {
    const id = Date.now() + Math.random()
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }))
    setTimeout(() => get().dismissToast(id), 3800)
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  // ── Winner overlay ────────────────────────────────────
  winnerOverlay: null,          // { member, monthNum, pool }
  showWinner: (payload) => set({ winnerOverlay: payload }),
  hideWinner: () => set({ winnerOverlay: null }),
}))

export default useAppStore

