/* src/components/bhishi/Standings.jsx
   Right sidebar: winners on top, remaining members below. */
import { drawDateFor, fmtDate } from '@/lib/format.js'
import styles from './Standings.module.css'

export function WinnersCard({ group }) {
  const byId = Object.fromEntries(group.members.map((m) => [m.id, m]))
  const rows = Object.entries(group.winners || {})
    .map(([i, id]) => ({ month: Number(i), member: byId[id] }))
    .filter((r) => r.member)
    .sort((a, b) => a.month - b.month)
  const pool = group.amount * group.members.length

  return (
    <div className="card">
      <div className="card-title">
        Winners
        <span className="card-title-meta">{rows.length} of {group.members.length}</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No draws yet. The first winner shows up here.</p>
      ) : (
        <ol className={styles.list}>
          {rows.map((r) => (
            <li key={r.month} className={styles.winRow}>
              <span className={styles.month}>M{String(r.month + 1).padStart(2, '0')}</span>
              <span className={styles.who}>
                <span className={styles.name}>{r.member.name}</span>
                <span className={styles.sub}>{fmtDate(drawDateFor(group, r.month))}</span>
              </span>
              <span className={styles.prize}>₹{pool.toLocaleString('en-IN')}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function RemainingCard({ group }) {
  const won = new Set(Object.values(group.winners || {}))
  const left = group.members.filter((m) => !won.has(m.id))
  const curr = group.currentMonth || 0

  return (
    <div className="card">
      <div className="card-title">
        Still to win
        <span className="card-title-meta">{left.length} left</span>
      </div>
      {left.length === 0 ? (
        <p className="text-sm text-muted">Everyone has won. The cycle is complete.</p>
      ) : (
        <>
          <p className={styles.next}>Next draw {fmtDate(drawDateFor(group, curr))}</p>
          <ul className={styles.chips}>
            {left.map((m) => (
              <li key={m.id} className={styles.chip}>
                {m.name}{m.isAdmin && <span className={styles.admin}>admin</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
