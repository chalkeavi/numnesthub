/* src/components/bhishi/DrawSection.jsx */
import { useEffect, useRef, useState } from 'react'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db } from '@/lib/db.js'
import { drawDateFor, fmtDate } from '@/lib/format.js'
import { sendWinnerEmails } from '@/lib/email.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './DrawSection.module.css'

const SPIN_MS = 6500
// NumNestHub palette: teal, blue, pale teal, deep blue, sky, ink
const COLORS  = ['#0e9aa7', '#2563eb', '#e3f4f7', '#0b7f9c', '#bfdbfe', '#1e3a5f']
const INK     = ['#fff', '#fff', '#0f2233', '#fff', '#0f2233', '#fff']

// Point on the wheel: angle in degrees clockwise from 12 o'clock
const pt = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180
  return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]
}

// Current rotation of an element, read from its live transform matrix
function liveAngle(el) {
  const m = getComputedStyle(el).transform
  if (!m || m === 'none') return 0
  const [a, b] = m.slice(7, -1).split(',').map(Number)
  return (Math.atan2(b, a) * 180) / Math.PI
}

export function DrawSection({ group, viewer }) {
  const { refreshGroup, showWinner, toast } = useAppStore()
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [current, setCurrent]   = useState(null) // name under the pointer
  const [tick, setTick]         = useState(0)
  const [picked, setPicked]     = useState(null)  // spun but not yet confirmed
  const [saving, setSaving]     = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualPick, setManualPick] = useState(null)
  const wheelRef = useRef(null)
  const eligibleRef = useRef([])

  const isAdmin     = !!viewer?.isAdmin
  const totalMonths = group.members.length
  const currMonth   = group.currentMonth || 0
  const allDone     = currMonth >= totalMonths
  const wonIds      = new Set(Object.values(group.winners || {}))
  const remaining   = group.members.filter((m) => !wonIds.has(m.id))
  // Members who said "not this month" sit out this month's wheel only (stored in the database)
  const withdrawn   = group.withdrawals?.[String(currMonth)] || []
  const eligible    = remaining.filter((m) => !withdrawn.includes(m.id))
  const n           = eligible.length
  const seg         = 360 / Math.max(n, 1)
  eligibleRef.current = eligible
  const drawDate    = drawDateFor(group, currMonth)
  const isDrawDay   = new Date() >= drawDate
  const admins      = group.members.filter((m) => m.isAdmin).map((m) => m.name)

  // While spinning, follow the pointer so the name under it flickers live
  useEffect(() => {
    if (!spinning) return
    const list = eligibleRef.current
    const step = 360 / list.length
    let raf, last = -1
    const loop = () => {
      const ang = ((360 - liveAngle(wheelRef.current)) % 360 + 360) % 360
      const idx = Math.floor(ang / step) % list.length
      if (idx !== last) { last = idx; setCurrent(list[idx]?.name); setTick((t) => t + 1) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [spinning])

  const busy = spinning || !!picked || saving

  // Save the winner for this month, announce it, and email everyone
  const confirmWinner = async (winner) => {
    setSaving(true)
    try {
      const updated = await db.recordWinner(group.id, currMonth, winner.id)
      setPicked(null); setCurrent(null)
      refreshGroup(updated)
      showWinner({ member: winner, monthNum: currMonth + 1, pool: group.amount * totalMonths, group: updated })
      sendWinnerEmails(updated, winner, currMonth + 1).then((failed) => {
        if (failed.length) toast(`Winner email failed for ${failed.join(', ')}`, 'warn')
      }).catch((err) => toast('Winner emails failed: ' + err.message, 'warn'))
    } catch (err) {
      toast('Error saving draw: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  // Picked member doesn't want it this month: take them off this month's wheel and spin again
  const withdraw = async () => {
    setSaving(true)
    try {
      refreshGroup(await db.addWithdrawal(group.id, currMonth, picked.id))
      toast(`${picked.name} sits out this month. Spin again.`, 'success')
      setPicked(null); setCurrent(null); setRotation(0)
    } catch (err) {
      toast('Could not save the withdrawal: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSpin = () => {
    if (busy || !n || !isAdmin || allDone || !isDrawDay) return
    const winIdx = crypto.getRandomValues(new Uint32Array(1))[0] % n
    const winner = eligible[winIdx]
    // Land the winner's slice under the pointer, a little off-centre so it feels natural
    const jitter = (Math.random() - 0.5) * seg * 0.6
    const target = (360 - (winIdx + 0.5) * seg + jitter + 360) % 360
    setRotation((r) => r - (r % 360) + 360 * 7 + target)
    setSpinning(true)

    setTimeout(() => {
      setSpinning(false)
      setCurrent(winner.name)
      setPicked(winner) // admin now confirms, or the member withdraws
    }, SPIN_MS + 200)
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.kicker}>{allDone ? 'Cycle complete' : `Month ${currMonth + 1} of ${totalMonths}`}</div>
      <h2 className={styles.title}>
        {allDone ? 'Every member has won once' : `The ${drawDate.toLocaleString('en-IN', { month: 'long' })} draw`}
      </h2>
      {!allDone && (
        <div className={styles.date}>
          {fmtDate(drawDate)} · {n} in the wheel
          {withdrawn.length > 0 && ` · ${withdrawn.length} sitting out this month`}
        </div>
      )}

      {!allDone && n === 0 && (
        <p className={styles.note}>Everyone left has withdrawn this month. Choose the winner manually.</p>
      )}

      {!allDone && n > 0 && (
        <div className={`${styles.stage} ${spinning ? styles.live : ''}`}>
          <div key={tick} className={styles.pointer} />
          <svg
            ref={wheelRef}
            className={styles.wheel}
            viewBox="0 0 300 300"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.82,.1,1)` : 'none',
            }}
          >
            {n === 1 ? (
              <circle cx="150" cy="150" r="146" fill={COLORS[0]} />
            ) : (
              eligible.map((m, i) => {
                const [x1, y1] = pt(146, i * seg)
                const [x2, y2] = pt(146, (i + 1) * seg)
                return (
                  <path
                    key={m.id}
                    d={`M150 150 L${x1} ${y1} A146 146 0 ${seg > 180 ? 1 : 0} 1 ${x2} ${y2} Z`}
                    fill={COLORS[i % COLORS.length]}
                    stroke="#0f2233" strokeWidth="1.5"
                  />
                )
              })
            )}
            {eligible.map((m, i) => {
              const mid = (i + 0.5) * seg
              const [x, y] = pt(92, mid)
              return (
                <text
                  key={m.id} x={x} y={y}
                  transform={`rotate(${mid > 180 ? mid + 90 : mid - 90} ${x} ${y})`} // keep left-half names upright
                  textAnchor="middle" dominantBaseline="middle"
                  fill={n === 1 ? '#fff' : INK[i % INK.length]}
                  className={styles.label}
                >
                  {m.name.length > 12 ? m.name.slice(0, 11) + '…' : m.name}
                </text>
              )
            })}
            <circle cx="150" cy="150" r="146" fill="none" stroke="#0f2233" strokeWidth="3" />
          </svg>
          <button
            type="button"
            className={styles.hub}
            onClick={handleSpin}
            disabled={!isAdmin || busy || !isDrawDay}
            aria-label="Spin the wheel"
          >
            {spinning ? '…' : isAdmin && isDrawDay && !busy ? 'SPIN' : '₹'}
          </button>
        </div>
      )}

      {!allDone && n > 0 && (
        <div className={styles.readout} aria-live="polite">
          {spinning ? current || '…' : current ? `${current}!` : ' '}
        </div>
      )}

      <div className={styles.action}>
        {allDone ? null : !isAdmin ? (
          <p className={styles.note}>Only admins ({admins.join(', ')}) can run the draw. You’ll get an email with the winner.</p>
        ) : !isDrawDay ? (
          <p className={styles.note}>The wheel unlocks on {fmtDate(drawDate)}.</p>
        ) : picked ? (
          <div className={styles.decide}>
            <p className={styles.note}>Does {picked.name} take this month’s pot?</p>
            <div className={styles.btnRow}>
              <button className={styles.drawBtn} onClick={() => confirmWinner(picked)} disabled={saving}>
                {saving ? 'Saving…' : `Confirm ${picked.name}`}
              </button>
              <button className={styles.ghostBtn} onClick={withdraw} disabled={saving}>
                Withdraw · not this month
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.btnRow}>
            {n > 0 && (
              <button className={styles.drawBtn} onClick={handleSpin} disabled={busy}>
                {spinning ? 'Spinning…' : 'Spin the wheel'}
              </button>
            )}
            <button className={styles.ghostBtn} onClick={() => setManualOpen(true)} disabled={busy}>
              Choose manually
            </button>
          </div>
        )}
      </div>

      {/* Manual pick: a member asked for this month on purpose */}
      <Modal
        open={manualOpen}
        onClose={() => { setManualOpen(false); setManualPick(null) }}
        title={manualPick ? `Give Month ${currMonth + 1} to ${manualPick.name}?` : 'Choose this month’s winner'}
        subtitle={manualPick
          ? `They receive ₹${(group.amount * totalMonths).toLocaleString('en-IN')} and come off the wheel for the rest of the cycle. Everyone is emailed.`
          : 'For when a member asks for this month on purpose. Only members who haven’t won yet are listed.'}
        maxWidth={460}
      >
        {!manualPick ? (
          <div className={styles.pickList}>
            {remaining.map((m) => (
              <button key={m.id} type="button" className={styles.pickItem} onClick={() => setManualPick(m)}>
                <span>{m.name}</span>
                {withdrawn.includes(m.id) && <span className={styles.sitOut}>withdrew this month</span>}
                <span>→</span>
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.btnRow} style={{ justifyContent: 'stretch' }}>
            <Button variant="secondary" size="md" onClick={() => setManualPick(null)}>← Back</Button>
            <Button
              variant="primary" size="md" style={{ flex: 1 }} loading={saving}
              onClick={async () => { await confirmWinner(manualPick); setManualOpen(false); setManualPick(null) }}
            >
              Confirm {manualPick.name}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
