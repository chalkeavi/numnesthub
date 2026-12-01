/* src/App.jsx */
import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import useAppStore        from '@/store/useAppStore.js'
import { db }             from '@/lib/db.js'
import { isSupabaseEnabled } from '@/lib/supabase.js'
import { Navbar }         from '@/components/layout/Navbar.jsx'
import { Footer }         from '@/components/layout/Footer.jsx'
import { LandingPage }    from '@/pages/LandingPage.jsx'
import { DashboardPage }  from '@/pages/DashboardPage.jsx'
import { CreateBhishiModal } from '@/components/bhishi/CreateBhishiModal.jsx'
import { LoginModal }        from '@/components/bhishi/LoginModal.jsx'
import { WinnerOverlay }     from '@/components/bhishi/WinnerOverlay.jsx'
import { Toasts }            from '@/components/ui/Toast.jsx'

let seedStarted = false // StrictMode runs effects twice in dev

export default function App() {
  const {
    createModalOpen, closeCreateModal,
    loginModalOpen,  closeLoginModal,
  } = useAppStore()

  // Seed one demo group on first visit (localStorage mode only)
  useEffect(() => {
    async function seedDemo() {
      if (isSupabaseEnabled || seedStarted) return
      seedStarted = true
      const existing = await db.getAllGroups()
      if (existing.length > 0) return
      const grp = await db.createGroup({
        name:       'Office Bhishi 2026',
        amount:     5000,
        drawDay:    15,
        startDate:  '2026-01-15',
        members: [
          { name: 'Priya Sharma', email: 'priya@example.com', phone: '+91 98765 43210' },
          { name: 'Rahul Verma',  email: 'rahul@example.com', isAdmin: true },
          { name: 'Sneha Patel',  email: 'sneha@example.com' },
          { name: 'Amit Gupta',   email: 'amit@example.com' },
          { name: 'Kavya Nair',   email: 'kavya@example.com' },
          { name: 'Rohan Singh',  email: 'rohan@example.com' },
        ],
      })
      if (grp?.members?.length >= 6) {
        await db.recordWinner(grp.id, 0, grp.members[2].id)
        await db.recordWinner(grp.id, 1, grp.members[5].id)
      }
    }
    seedDemo().catch(() => {})
  }, [])

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Navbar />
      <main>
        <Routes>
          <Route path="/"              element={<LandingPage />} />
          <Route path="/dashboard/:id" element={<DashboardPage />} />
          <Route path="*"              element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />

      <CreateBhishiModal open={createModalOpen} onClose={closeCreateModal} />
      <LoginModal        open={loginModalOpen}  onClose={closeLoginModal} />
      <WinnerOverlay />
      <Toasts />
    </BrowserRouter>
  )
}

