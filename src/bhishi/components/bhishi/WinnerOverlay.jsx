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

  const { member, monthNum, pool, group } = winnerOverlay

  // Progress, winners so far and who is still waiting
  const total = group?.members.length || 0
  const past = group
    ? Object.entries(group.winners || {})
      .map(([m, id]) => ({ month: Number(m), m: group.members.find((x) => x.id === id) }))
      .filter((w) => w.m).sort((a, b) => a.month - b.month)
    : []
  const wonIds = new Set(past.map((w) => w.m.id))
  const remaining = group ? group.members.filter((m) => !wonIds.has(m.id)) : []
  const done = total - remaining.length
  const pct = total ? Math.round((done / total) * 100) : 0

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

        {group && (
          <div className={styles.details}>
            <div className={styles.progressHead}>
              <span>{done} of {total} months done</span>
              <b>{remaining.length ? `${remaining.length} left` : 'Cycle complete'}</b>
            </div>
            <div className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Months done">
              <i style={{ '--w': `${pct}%` }} />
            </div>

            <div className={styles.section}>Winners so far</div>
            <ol className={styles.timeline}>
              {past.map((w) => (
                <li key={w.month} className={w.month === monthNum - 1 ? styles.now : ''}>
                  <span className={styles.mnum}>M{w.month + 1}</span>
                  <span className={styles.wname}>{w.m.name}</span>
                </li>
              ))}
            </ol>

            {remaining.length > 0 && (
              <>
                <div className={styles.section}>Still to win · {remaining.length}</div>
                <div className={styles.chips}>
                  {remaining.map((m) => <span key={m.id}>{m.name}</span>)}
                </div>
                <p className={styles.odds}>Next month each of them has a 1 in {remaining.length} chance. Everyone gets this summary by email.</p>
              </>
            )}
          </div>
        )}

        <Button variant="primary" size="lg" fullWidth onClick={hideWinner}>
          Back to the ledger
        </Button>
      </div>
    </div>
  )
}

