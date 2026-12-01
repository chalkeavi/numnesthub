/* src/components/ui/Toast.jsx */
import { useEffect, useState } from 'react'
import useAppStore from '@/store/useAppStore.js'
import styles from './Toast.module.css'

function ToastItem({ toast }) {
  const dismiss = useAppStore((s) => s.dismissToast)
  const [leaving, setLeaving] = useState(false)

  const handleDismiss = () => {
    setLeaving(true)
    setTimeout(() => dismiss(toast.id), 300)
  }

  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), 3200)
    return () => clearTimeout(t)
  }, [])

  const icon = {
    success: '✓',
    warn:    '⚠',
    error:   '✕',
    '':      'ℹ',
  }[toast.type] || 'ℹ'

  return (
    <div
      className={[styles.toast, styles[toast.type] || '', leaving ? styles.leaving : ''].join(' ')}
      onClick={handleDismiss}
    >
      <span className={styles.icon}>{icon}</span>
      <span className={styles.message}>{toast.message}</span>
    </div>
  )
}

export function Toasts() {
  const toasts = useAppStore((s) => s.toasts)
  return (
    <div className={styles.container}>
      {toasts.map((t) => <ToastItem key={t.id} toast={t} />)}
    </div>
  )
}

