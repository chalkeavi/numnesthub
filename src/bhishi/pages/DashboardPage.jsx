/* src/pages/DashboardPage.jsx */
import { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { db, session, isGroupActive } from '@/lib/db.js'
import { memberLink } from '@/lib/email.js'
import { nth, drawDateFor, fmtDate } from '@/lib/format.js'
import useAppStore from '@/store/useAppStore.js'
import { Button }        from '@/components/ui/Button.jsx'
import { DrawSection }   from '@/components/bhishi/DrawSection.jsx'
import { MembersTable }  from '@/components/bhishi/MembersTable.jsx'
import { WinnersCard, RemainingCard } from '@/components/bhishi/Standings.jsx'
import { RemindersCard } from '@/components/bhishi/RemindersCard.jsx'
import { EmailGate }     from '@/components/bhishi/EmailGate.jsx'
import { PastWinnersModal, pastMonthCount } from '@/components/bhishi/PastWinnersModal.jsx'
import { ProfileModal }  from '@/components/bhishi/ProfileModal.jsx'
import { DeleteGroupModal } from '@/components/bhishi/DeleteGroupModal.jsx'
import styles from './DashboardPage.module.css'

export function DashboardPage() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const token    = params.get('m')
  const { currentGroup, viewer, setGroup, openLoginModal, toast } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [greetName, setGreetName] = useState(null) // from a personal link, before email check
  const [reload, setReload] = useState(0)
  const [pastOpen, setPastOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        // Personal link from the invite email: it only says who we expect.
        // They still confirm with an emailed code before getting in.
        if (token) {
          const preview = await db.groupPreview(id, token)
          if (!active) return
          setGreetName(preview?.greetName || null)
          navigate(`/dashboard/${id}`, { replace: true })
          return
        }
        const grp = await db.getGroup(id)
        if (!active) return
        if (!grp) {
          // Not a member yet (or not signed in): show only the name, behind the email gate
          const preview = await db.groupPreview(id)
          if (!active) return
          if (!preview) {
            toast('Bhishi group not found.', 'warn')
            navigate('/')
            return
          }
          setGroup({ id, name: preview.name, members: [] }, null)
          return
        }
        const me = await db.getViewer(grp)
        if (!active) return
        if (me) { session.set(grp.id, me.token); session.touch(grp.id) }
        setGroup(grp, me)
      } catch (err) {
        toast('Error loading group: ' + err.message, 'error')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [id, token, location.key, reload, navigate, setGroup, toast])

  if (loading || !currentGroup || currentGroup.id !== id) {
    return (
      <div className={styles.loadingWrap}>
        <div className={styles.spinner} />
        <p className="text-muted text-sm">Opening the ledger…</p>
      </div>
    )
  }

  // Private group: members get in with an emailed code (or their Bhishi code)
  if (!viewer) {
    return (
      <div className={styles.wrap}>
        <EmailGate group={currentGroup} greetName={greetName} onDone={() => setReload((r) => r + 1)} />
      </div>
    )
  }

  const g         = currentGroup
  const total     = g.members.length
  const currMonth = g.currentMonth || 0
  const pool      = g.amount * total
  const active    = isGroupActive(g)
  const myLink    = memberLink(g, viewer)
  const isCreator = g.members[0]?.id === viewer.id // the creator is always the first member

  const copy = (text, what) =>
    navigator.clipboard.writeText(text).then(() => toast(`${what} copied`, 'success'))

  return (
    <div className={styles.wrap}>
      {/* ── HEADER ── */}
      <header className={styles.header}>
        <div className={styles.headerMeta}>
          <p className={styles.kicker}>Bhishi · started by {g.adminName}</p>
          <h1>{g.name}</h1>
          <p className={styles.facts}>
            <span className="mono">₹{Number(g.amount).toLocaleString('en-IN')}</span> a month ·{' '}
            {total} members · draw on the {g.drawDay}{nth(g.drawDay)} ·{' '}
            <span className={active ? styles.active : styles.inactive}>{active ? 'Active' : 'Inactive'}</span>
          </p>
        </div>
        <div className={styles.you}>
          <span className={styles.youLabel}>Signed in as</span>
          <span className={styles.youName}>
            {viewer.name}{viewer.isAdmin && <span className={styles.adminTag}>Admin</span>}
          </span>
          <span className={styles.youActions}>
            <button type="button" className={styles.switch} onClick={() => setProfileOpen(true)}>Edit profile</button>
            <button type="button" className={styles.switch} onClick={openLoginModal}>Switch</button>
          </span>
        </div>
      </header>
      {profileOpen && (
        <ProfileModal group={g} viewer={viewer} onClose={() => setProfileOpen(false)} onSaved={() => setReload((r) => r + 1)} />
      )}

      {deleteOpen && (
        <DeleteGroupModal group={g} viewer={viewer} onClose={() => setDeleteOpen(false)}
          onDeleted={() => { session.remove(g.id); toast(`“${g.name}” was deleted.`, 'success'); navigate('/') }} />
      )}

      {/* ── STATS ── */}
      <div className={styles.statsRow}>
        <div className={styles.stat}>
          <div className={styles.statLabel}>Pot each month</div>
          <div className={styles.statVal}>₹{pool.toLocaleString('en-IN')}</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statLabel}>Month</div>
          <div className={styles.statVal}>{Math.min(currMonth + 1, total)}<small> / {total}</small></div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statLabel}>Next draw</div>
          <div className={styles.statVal}>{active ? fmtDate(drawDateFor(g, currMonth)) : '—'}</div>
        </div>
      </div>

      {/* ── 2-COLUMN BODY ── */}
      <div className={styles.cols}>
        <div className={styles.mainCol}>
          {viewer.isAdmin && currMonth === 0 && pastMonthCount(g) > 0 && (
            <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div className="card-title" style={{ marginBottom: 4 }}>Started before NumNestHub?</div>
                <p className="text-sm text-muted">{pastMonthCount(g)} month{pastMonthCount(g) > 1 ? 's have' : ' has'} already had a draw. Record who won, so the wheel carries on from the right month.</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => setPastOpen(true)}>Record earlier winners</Button>
            </div>
          )}
          {pastOpen && (
            <PastWinnersModal open group={g} onClose={() => setPastOpen(false)} onSaved={() => setReload((r) => r + 1)} />
          )}
          <DrawSection key={g.id} group={g} viewer={viewer} />
          <MembersTable group={g} viewer={viewer} onChanged={() => setReload((r) => r + 1)} />
          {viewer.isAdmin && <RemindersCard group={g} />}
        </div>

        <aside className={styles.sideCol}>
          <WinnersCard group={g} />
          <RemainingCard group={g} />
          <div className="card">
            <div className="card-title">Your keys</div>
            <p className="text-xs text-muted">Keep these private. Either one opens this Bhishi as you.</p>
            <div className="share-box">
              <input type="text" readOnly value={viewer.code} style={{ fontWeight: 700, letterSpacing: '.15em', color: 'var(--text)' }} />
              <Button variant="secondary" size="sm" onClick={() => copy(viewer.code, 'Bhishi code')}>Copy</Button>
            </div>
            <div className="share-box">
              <input type="text" readOnly value={myLink} />
              <Button variant="secondary" size="sm" onClick={() => copy(myLink, 'Personal link')}>Copy</Button>
            </div>
          </div>
          {isCreator && (
            <div className="card">
              <div className="card-title">Delete this Bhishi</div>
              <p className="text-xs text-muted">Only you, as the person who started it, can delete it. It disappears for every member and can’t come back.</p>
              <Button variant="danger" size="sm" style={{ marginTop: 10 }} onClick={() => setDeleteOpen(true)}>Delete Bhishi</Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
