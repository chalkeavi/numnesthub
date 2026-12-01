/* src/components/bhishi/WinnerOverlay.jsx */
import { useMemo } from 'react'
import useAppStore from '@/store/useAppStore.js'
import { Button } from '@/components/ui/Button.jsx'
import styles from './WinnerOverlay.module.css'

const COLORS = ['#0ea5b7', '#2563eb', '#7fe0ea', '#bfdbfe', '#0f2233', '#22c3a6']

export function WinnerOverlay() {
  const { winnerOverlay, hideWinner } = useAppStore()

  const confetti = useMemo(() => {
    if (!winnerOverlay) return []
    return Array.from({ length: 120 }, (_, i) => ({
      id:       i,
      left:     `${Math.random() * 100}vw`,
      color:    COLORS[i % COLORS.length],
      w:        `${6 + Math.random() * 6}px`,
      h:        `${10 + Math.random() * 10}px`,
      duration: `${2 + Math.random() * 2.5}s`,
      delay:    `${Math.random() * 0.7}s`,
    }))
  }, [winnerOverlay])

  if (!winnerOverlay) return null

  const { member, monthNum, pool } = winnerOverlay

  return (
    <div className={styles.overlay}>
      <div className={styles.confetti}>
        {confetti.map((c) => (
          <div
            key={c.id}
            className={styles.piece}
            style={{
              left: c.left,
              background: c.color,
              width: c.w,
              height: c.h,
              animationDuration: c.duration,
              animationDelay: c.delay,
            }}
          />
        ))}
      </div>

      <div className={styles.card}>
        <div className={styles.kicker}>Month {monthNum} winner</div>
        <div className={styles.name}>{member.name}</div>
        <div className={styles.amount}>₹{Number(pool).toLocaleString('en-IN')}</div>
        <Button variant="primary" size="lg" fullWidth onClick={hideWinner}>
          Back to the ledger
        </Button>
      </div>
    </div>
  )
}

