/* src/components/bhishi/PastWinnersModal.jsx
   For a Bhishi that was already running before it came to NumNestHub: the admin
   records who won each month that has already been drawn. Saved in one go, with
   no emails. The database checks admin rights, dates and duplicates. */
import { useMemo, useState } from 'react'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db } from '@/lib/db.js'
import { drawDateFor, fmtDate } from '@/lib/format.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './PastWinnersModal.module.css'

// Months (from the first) whose draw date is today or earlier
export function pastMonthCount(group) {
  const today = new Date()
  let n = 0
  while (n < group.members.length && drawDateFor(group, n) <= today) n++
  return n
}

export function PastWinnersModal({ open, group, onClose, onSaved }) {
  const toast = useAppStore((s) => s.toast)
  const months = useMemo(() => pastMonthCount(group), [group])
  const [picks, setPicks] = useState(() => Array(months).fill(''))
  const [saving, setSaving] = useState(false)

  // Winners must be filled from Month 1 without gaps; later months can be left for the wheel
  const filled = picks.findIndex((p) => !p) === -1 ? picks.length : picks.findIndex((p) => !p)
  const chosen = picks.slice(0, filled)
  const member = (id) => group.members.find((m) => m.id === id)

  const setPick = (i, id) => setPicks((ps) => ps.map((p, j) => (j === i ? id : j > i && !id ? '' : p)))

  const save = async () => {
    if (!chosen.length) { toast('Choose the Month 1 winner first', 'warn'); return }
    setSaving(true)
    try {
      const updated = await db.importPastWinners(group.id, chosen)
      toast(`Saved ${chosen.length} earlier winner${chosen.length > 1 ? 's' : ''}. No emails were sent.`, 'success')
      onSaved?.(updated)
      onClose?.()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record earlier winners"
      subtitle={`This Bhishi started on ${fmtDate(new Date(`${group.startDate}T00:00:00`))}, so ${months} month${months === 1 ? ' has' : 's have'} already had a draw. Pick who won each one. Members get no email for these.`}
      maxWidth={560}
    >
      <div className={styles.list}>
        {picks.map((pick, i) => {
          const locked = i > filled
          const takenElsewhere = new Set(picks.filter((p, j) => p && j !== i))
          return (
            <div key={i} className={`${styles.row} ${locked ? styles.locked : ''}`}>
              <div className={styles.month}>
                <span className={styles.num}>Month {i + 1}</span>
                <span className={styles.date}>{fmtDate(drawDateFor(group, i))}</span>
              </div>
              <select
                id={`past-month-${i}`}
                aria-label={`Winner of month ${i + 1}`}
                className="form-input"
                value={pick}
                disabled={locked || saving}
                onChange={(e) => setPick(i, e.target.value)}
              >
                <option value="">{i === filled ? 'Choose the winner…' : 'Not recorded'}</option>
                {group.members.map((m) => (
                  <option key={m.id} value={m.id} disabled={takenElsewhere.has(m.id)}>{m.name}</option>
                ))}
              </select>
            </div>
          )
        })}
      </div>

      <p className={styles.note}>
        {chosen.length
          ? `Saving ${chosen.length} winner${chosen.length > 1 ? 's' : ''}: ${chosen.map((id) => member(id)?.name).join(', ')}. The wheel then continues from Month ${chosen.length + 1}.`
          : 'Leave the rest empty if the wheel should pick them here.'}
        {' '}Do this before adding anyone else: no new members can join once winners are recorded.
      </p>

      <div className={styles.actions}>
        <Button variant="secondary" size="md" onClick={onClose} disabled={saving}>Skip for now</Button>
        <Button variant="primary" size="md" style={{ flex: 2 }} onClick={save} loading={saving} disabled={!chosen.length}>
          Save {chosen.length || ''} earlier winner{chosen.length === 1 ? '' : 's'}
        </Button>
      </div>
    </Modal>
  )
}
