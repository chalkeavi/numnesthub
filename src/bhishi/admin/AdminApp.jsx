/* src/admin/AdminApp.jsx
   Hidden site-owner page (/admin/bhishi). Not linked from any menu.
   Email → login code → (server: is this email a site admin?) → secret key → all Bhishis. */
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button.jsx'
import { Footer } from '@/components/layout/Footer.jsx'
import { LogoMark } from '@/components/layout/SiteMarks.jsx'
import { nth } from '@/lib/format.js'
import { adminDb, sendAdminCode, verifyAdminCode, adminStatus, unlock, loadBhishis, signOut, deleteBhishi, restoreBhishi, purgeBhishi } from './adminClient.js'
import styles from './Admin.module.css'

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim())
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
const fmt = (d) => d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–'

export function AdminApp() {
  // checking | email | otp | key | nokey | data
  const [step, setStep] = useState('checking')
  const [email, setEmail] = useState('')

  // A login from earlier in this tab: pick up where it was
  useEffect(() => {
    if (!adminDb) { setStep('email'); return }
    adminDb.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setStep('email'); return }
      try {
        const s = await adminStatus()
        setEmail(data.session.user.email || '')
        setStep(s.unlocked ? 'data' : s.admin ? (s.has_key ? 'key' : 'nokey') : 'email')
        if (!s.admin) await signOut()
      } catch { setStep('email') }
    })
  }, [])

  const restart = async () => { await signOut(); setStep('email') }

  return (
    <>
      <header className={styles.top}>
        <div className={`wrap ${styles.topInner}`}>
          <a className="brand" href="/"><LogoMark id="lg-admin" /><span>NumNest<b>Hub</b></span></a>
          <span className={styles.badge}>Site admin</span>
        </div>
      </header>
      <main className={`wrap ${styles.main}`}>
        {!adminDb && <p className={styles.error}>This page needs the live database (Supabase settings are missing in this build).</p>}
        {step === 'checking' && <p className="text-muted">Checking…</p>}
        {step === 'email' && <EmailStep email={email} setEmail={setEmail} onSent={() => setStep('otp')} />}
        {step === 'otp' && <OtpStep email={email} onBack={() => setStep('email')} onNext={setStep} />}
        {step === 'nokey' && <NoKeyStep onRestart={restart} />}
        {step === 'key' && <KeyStep onUnlocked={() => setStep('data')} onRestart={restart} />}
        {step === 'data' && <Dashboard email={email} onLocked={() => setStep('key')} onSignOut={restart} />}
      </main>
      <Footer />
    </>
  )
}

function Gate({ kicker, title, text, children }) {
  return (
    <div className={`card ${styles.gate}`}>
      <p className={styles.kicker}>{kicker}</p>
      <h1>{title}</h1>
      {text && <p className="text-sm text-muted">{text}</p>}
      {children}
    </div>
  )
}

function EmailStep({ email, setEmail, onSent }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!isEmail(email)) { setError('Enter a valid email address.'); return }
    setLoading(true); setError('')
    try { await sendAdminCode(email.trim().toLowerCase()); onSent() }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  return (
    <Gate kicker="Restricted" title="Site admin" text="Enter your admin email. We’ll send you a one-time login code.">
      <form onSubmit={submit} className={styles.form}>
        <input className="form-input" type="email" autoComplete="email" placeholder="you@example.com" autoFocus
          value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} />
        {error && <p className={styles.error}>{error}</p>}
        <Button type="submit" variant="primary" size="md" fullWidth loading={loading} disabled={!adminDb}>Email me a code</Button>
      </form>
    </Gate>
  )
}

function OtpStep({ email, onBack, onNext }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      if (!(await verifyAdminCode(email.trim().toLowerCase(), code))) { setError('Wrong or expired code.'); return }
      const s = await adminStatus()
      if (!s.admin) { await signOut(); setError('This email does not have site admin access.'); setCode(''); return }
      onNext(s.has_key ? 'key' : 'nokey')
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  return (
    <Gate kicker="Step 2 of 3" title="Check your email" text={`If ${email} is a site admin, a login code is on its way. Enter it below.`}>
      <form onSubmit={submit} className={styles.form}>
        <input className={`form-input ${styles.code}`} inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="Code" autoFocus
          value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError('') }} />
        {error && <p className={styles.error}>{error}</p>}
        <Button type="submit" variant="primary" size="md" fullWidth loading={loading} disabled={code.length < 6}>Verify</Button>
        <button type="button" className={styles.link} onClick={onBack}>Use a different email</button>
      </form>
    </Gate>
  )
}

function KeyStep({ onUnlocked, onRestart }) {
  const [secret, setSecret] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      if (await unlock(secret)) { setSecret(''); onUnlocked() }
      else setError('That key is not right.')
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  return (
    <Gate kicker="Step 3 of 3" title="Enter your key" text="Your email is verified. Enter your secret admin key to continue. It unlocks this tab for 2 hours.">
      <form onSubmit={submit} className={styles.form}>
        <input className="form-input" type="password" autoComplete="current-password" placeholder="Admin key" autoFocus
          value={secret} onChange={(e) => { setSecret(e.target.value); setError('') }} />
        {error && <p className={styles.error}>{error}</p>}
        <Button type="submit" variant="primary" size="md" fullWidth loading={loading} disabled={!secret}>Unlock</Button>
        <button type="button" className={styles.link} onClick={onRestart}>Sign out</button>
      </form>
    </Gate>
  )
}

function NoKeyStep({ onRestart }) {
  return (
    <Gate kicker="Key not set" title="Set your admin key first"
      text="Your email is a site admin, but no secret key has been set for it yet, so access stays closed. Set the key in the Supabase SQL Editor (see supabase/migrations/006_site_admins.sql), then sign in again.">
      <Button variant="secondary" size="md" fullWidth onClick={onRestart}>Sign out</Button>
    </Gate>
  )
}

const TABS = [
  { id: 'active',    label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'deleted',   label: 'Deleted' },
]

function Dashboard({ email, onLocked, onSignOut }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('active')
  const [open, setOpen] = useState(() => new Set())

  const load = () => {
    setError('')
    loadBhishis().then(setRows).catch((err) => { if (err.locked) onLocked(); else setError(err.message) })
  }
  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (fn, id) => {
    try { await fn(id); load() }
    catch (err) { if (err.locked) onLocked(); else setError(err.message) }
  }

  const counts = useMemo(() => {
    const c = { active: 0, completed: 0, deleted: 0 }
    for (const g of rows || []) c[g.status] = (c[g.status] || 0) + 1
    return c
  }, [rows])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (rows || []).filter((g) => g.status === tab &&
      (!q || g.name.toLowerCase().includes(q) || g.admin_name.toLowerCase().includes(q)))
  }, [rows, query, tab])

  const totals = useMemo(() => {
    const live = (rows || []).filter((g) => g.status !== 'deleted')
    return {
      bhishis: live.length,
      members: live.reduce((n, g) => n + g.member_count, 0),
      pot: (rows || []).filter((g) => g.status === 'active').reduce((n, g) => n + g.amount * g.member_count, 0),
    }
  }, [rows])

  const toggle = (id) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  return (
    <div className={styles.dash}>
      <div className={styles.dashHead}>
        <div>
          <p className={styles.kicker}>Site admin</p>
          <h1>All Bhishis</h1>
          <p className="text-sm text-muted">Signed in as {email}. Member emails and phone numbers are masked.</p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" size="sm" onClick={load}>Refresh</Button>
          <Button variant="secondary" size="sm" onClick={onSignOut}>Lock &amp; sign out</Button>
        </div>
      </div>

      <div className={styles.tiles}>
        <Tile label="Bhishis recorded" value={totals.bhishis} />
        <Tile label="Running now" value={counts.active} />
        <Tile label="Members" value={totals.members} />
        <Tile label="Monthly pots, running" value={inr(totals.pot)} />
      </div>

      <div className={`card ${styles.listCard}`}>
        <div className={styles.listHead}>
          <div className={styles.tabs} role="tablist">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
                className={`${styles.tab} ${tab === t.id ? styles.tabOn : ''}`} onClick={() => setTab(t.id)}>
                {t.label}<span>{counts[t.id] || 0}</span>
              </button>
            ))}
          </div>
          <input className="form-input" type="search" placeholder="Search by Bhishi or creator name"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {tab === 'deleted' && (
          <p className={styles.note}>Deleted Bhishis are hidden from their members. Each one is removed for good 30 days after it was deleted.</p>
        )}
        {error && <p className={styles.error}>{error}</p>}
        {!rows && !error && <p className={`text-muted ${styles.empty}`}>Loading…</p>}
        {rows && shown.length === 0 && <p className={`text-muted ${styles.empty}`}>{query ? 'No Bhishi matches that search.' : `No ${tab} Bhishis.`}</p>}

        {shown.length > 0 && (
          <div className={styles.colHead} aria-hidden="true">
            <span>Bhishi</span><span>Amount</span><span>Start</span><span>{tab === 'deleted' ? 'Removed on' : 'End'}</span><span>Members</span><span />
          </div>
        )}
        <ul className={styles.list}>
          {shown.map((g) => {
            const isOpen = open.has(g.id)
            return (
              <li key={g.id} className={`${styles.item} ${isOpen ? styles.itemOpen : ''}`}>
                <button type="button" className={styles.row} aria-expanded={isOpen} aria-controls={`m-${g.id}`} onClick={() => toggle(g.id)}>
                  <span className={styles.name}>
                    <b>{g.name}</b>
                    <small>
                      by {g.admin_name} · draw on the {g.draw_day}{nth(g.draw_day)} · {g.months_done}/{g.member_count} drawn
                      {g.deleted_at && ` · deleted ${fmt(g.deleted_at)} by ${g.deleted_by === 'site_admin' ? 'site admin' : 'creator'}`}
                    </small>
                  </span>
                  <span className={styles.cell} data-label="Amount">{inr(g.amount)}<small>/month</small></span>
                  <span className={styles.cell} data-label="Start">{fmt(g.start_date)}</span>
                  {tab === 'deleted'
                    ? <span className={styles.cell} data-label="Removed on">{fmt(g.purge_at)}</span>
                    : <span className={styles.cell} data-label="End">{fmt(g.end_date)}</span>}
                  <span className={styles.cell} data-label="Members"><span className={styles.count}>{g.member_count}</span></span>
                  <span className={styles.chev} aria-hidden="true">›</span>
                </button>
                {isOpen && (
                  <div id={`m-${g.id}`} className={styles.members}>
                    <table>
                      <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th></tr></thead>
                      <tbody>
                        {g.members.map((m, i) => (
                          <tr key={i}>
                            <td className={styles.mono}>{i + 1}</td>
                            <td>{m.name}{i === 0 && <span className={styles.tag}>Creator</span>}{m.is_admin && i > 0 && <span className={styles.tag}>Group admin</span>}</td>
                            <td className={styles.mono}>{m.email || '–'}</td>
                            <td className={styles.mono}>{m.phone || '–'}</td>
                            <td>{m.won_month
                              ? <span className={styles.won}>Won month {m.won_month} · {fmt(m.won_date)}</span>
                              : <span className={styles.waiting}>Waiting</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <RowActions group={g}
                      onDelete={() => act(deleteBhishi, g.id)}
                      onRestore={() => act(restoreBhishi, g.id)}
                      onPurge={() => act(purgeBhishi, g.id)} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

// Destructive buttons sit at the bottom of the open row, and each asks once more
function RowActions({ group, onDelete, onRestore, onPurge }) {
  const [ask, setAsk] = useState(null) // 'delete' | 'purge' | null
  const [busy, setBusy] = useState(false)
  const run = async (fn) => { setBusy(true); await fn(); setBusy(false); setAsk(null) }
  const deleted = group.status === 'deleted'

  if (ask) {
    return (
      <div className={`${styles.rowActions} ${styles.confirm}`}>
        <p>{ask === 'purge'
          ? <>Delete <b>{group.name}</b> for good now? This can’t be undone.</>
          : <>Delete <b>{group.name}</b>? Its {group.member_count} members lose access at once. You can restore it from Deleted for 30 days.</>}
        </p>
        <span>
          <Button variant="secondary" size="sm" onClick={() => setAsk(null)}>Cancel</Button>
          <Button variant="danger" size="sm" loading={busy} onClick={() => run(ask === 'purge' ? onPurge : onDelete)}>
            {ask === 'purge' ? 'Yes, delete for good' : 'Yes, delete'}
          </Button>
        </span>
      </div>
    )
  }
  return (
    <div className={styles.rowActions}>
      {deleted ? (
        <>
          <Button variant="secondary" size="sm" loading={busy} onClick={() => run(onRestore)}>Restore</Button>
          <Button variant="danger" size="sm" onClick={() => setAsk('purge')}>Delete for good</Button>
        </>
      ) : (
        <Button variant="danger" size="sm" onClick={() => setAsk('delete')}>Delete Bhishi</Button>
      )}
    </div>
  )
}

function Tile({ label, value }) {
  return (
    <div className={`card ${styles.tile}`}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  )
}
