/* src/components/ui/Modal.jsx */
import { useEffect } from 'react'
import styles from './Modal.module.css'

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 540 }) {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div
      className={styles.overlay}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}
    >
      <div className={styles.modal} style={{ maxWidth }}>
        <button className={styles.close} onClick={onClose} aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>

        {title && <h2 className={styles.title}>{title}</h2>}
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}

        <div className={styles.body}>{children}</div>
      </div>
    </div>
  )
}

