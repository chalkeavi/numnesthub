/* src/components/bhishi/CreateBhishiModal.jsx */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db, session, normEmail, labelProblem } from '@/lib/db.js'
import { sendInvites, isEmailConfigured } from '@/lib/email.js'
import { isSupabaseEnabled } from '@/lib/supabase.js'
import { requestOtp, verifyOtp, signedInEmail } from '@/lib/otp.js'
import { nth, drawDateFor, fmtDate } from '@/lib/format.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './CreateBhishiModal.module.css'

const EMPTY_MEMBER = () => ({ key: Date.now() + Math.random(), name: '', phone: '', email: '', isAdmin: false })
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim())

const initForm = () => ({
  bhishiName: '',
  amount:     '',
  drawDay:    '15',
  startDate:  new Date().toISOString().split('T')[0],
})

export function CreateBhishiModal({ open, onClose }) {
  const navigate  = useNavigate()
  const { setGroup, toast } = useAppStore()

  const [step, setStep]       = useState(1)
  const [form, setForm]       = useState(initForm)
  const [members, setMembers] = useState([EMPTY_MEMBER(), EMPTY_MEMBER()])
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false) // Supabase: creator proves their email first
  const [otp, setOtp]         = useState('')

  // ── Field helpers ─────────────────────────────────
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const updateMember = (key, field, val) =>
    setMembers((ms) => ms.map((m) => m.key === key ? { ...m, [field]: val } : m))

  const addMember = () => setMembers((ms) => [...ms, EMPTY_MEMBER()])

  const removeMember = (key) => {
    if (members.length <= 2) { toast('Minimum 2 members required', 'warn'); return }
    setMembers((ms) => ms.filter((m) => m.key !== key))
  }

  // ── Validation ────────────────────────────────────
  const validateStep1 = () => {
    const nameProblem = labelProblem(form.bhishiName, 'Bhishi name')
    if (nameProblem) { toast(nameProblem, 'warn'); return false }
    if (!String(form.amount).trim() || Number(form.amount) <= 0) {
      toast('Amount per person is required', 'warn')
      return false
    }
    const day = Number(form.drawDay)
    if (!Number.isInteger(day) || day < 1 || day > 28) { toast('Draw day must be between 1 and 28', 'warn'); return false }
    if (!form.startDate) { toast('Start date is required', 'warn'); return false }
    return true
  }

  const validateStep2 = () => {
    const seen = new Set()
    if (members.length > 50) { toast('A Bhishi can have up to 50 members', 'warn'); return false }
    for (const m of members) {
      if (!m.name.trim())   { toast('All member names are required', 'warn'); return false }
      const p = labelProblem(m.name, `The name "${m.name.trim().slice(0, 20)}"`)
      if (p) { toast(p, 'warn'); return false }
      if (!isEmail(m.email)) { toast(`Enter a valid email for ${m.name.trim()}`, 'warn'); return false }
      const e = normEmail(m.email)
      if (seen.has(e))      { toast(`${e} is added twice`, 'warn'); return false }
      seen.add(e)
    }
    return true
  }

  // ── Navigation ────────────────────────────────────
  const goStep = (n) => {
    if (n === 2 && !validateStep1()) return
    if (n === 3 && !validateStep2()) return
    setStep(n)
  }

  // ── Create ────────────────────────────────────────
  const creatorEmail = normEmail(members[0]?.email)

  // With Supabase, only someone who proved they own the creator's email can create the group
  const handleCreate = async () => {
    if (isSupabaseEnabled && (await signedInEmail()) !== creatorEmail) {
      setLoading(true)
      try {
        await requestOtp(creatorEmail, { anyEmail: true })
        setOtp(''); setVerifying(true)
        toast(`We sent a login code to ${creatorEmail}`, 'success')
      } catch (err) {
        toast(err.message, 'error')
      } finally {
        setLoading(false)
      }
      return
    }
    createNow()
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    setLoading(true)
    const ok = await verifyOtp(creatorEmail, otp).catch(() => false)
    setLoading(false)
    if (!ok) { toast('Wrong or expired code', 'error'); return }
    setVerifying(false)
    createNow()
  }

  const createNow = async () => {
    setLoading(true)
    try {
      const group = await db.createGroup({
        name:       form.bhishiName.trim(),
        amount:     Number(form.amount),
        drawDay:    Number(form.drawDay),
        startDate:  form.startDate,
        members,    // members[0] = creator, always admin
      })

      // Sign this device in as the creator (no passwords)
      const creator = await db.getViewer(group) || group.members[0]
      session.set(group.id, creator.token || creator.id)

      const failed = await sendInvites(group).catch(() => ['everyone'])
      if (failed.length) {
        toast(`Bhishi created, but emails to ${failed.join(', ')} failed. Resend them from the dashboard.`, 'warn')
      } else {
        toast(
          isEmailConfigured
            ? `🎉 Bhishi created! Invite emails sent to ${group.members.length} members.`
            : '🎉 Bhishi created! (Test mode: emails saved locally, not sent.)',
          'success',
        )
      }

      setGroup(group, creator)
      handleClose()
      navigate(`/dashboard/${group.id}`)
    } catch (err) {
      toast('Failed to create group: ' + err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  // ── Reset & close ─────────────────────────────────
  const handleClose = () => {
    setStep(1); setForm(initForm); setVerifying(false); setOtp('')
    setMembers([EMPTY_MEMBER(), EMPTY_MEMBER()])
    onClose?.()
  }

  // ── Review summary values ─────────────────────────
  const amount     = Number(form.amount) || 0
  const totalPool  = amount * members.length
  const firstDraw  = form.startDate && form.drawDay
    ? fmtDate(drawDateFor({ startDate: form.startDate, drawDay: form.drawDay }, 0))
    : '—'

  return (
    <Modal open={open} onClose={handleClose} maxWidth={720}>
      {/* Step indicator */}
      <div className={styles.stepBar}>
        {['Group Info', 'Add Members', 'Review'].map((label, i) => {
          const n    = i + 1
          const done = step > n
          const curr = step === n
          return (
            <div key={n} className={[styles.stepDot, done ? styles.done : '', curr ? styles.curr : ''].join(' ')}>
              <div className={styles.stepCircle}>{done ? '✓' : n}</div>
              <div className={styles.stepLabel}>{label}</div>
              {i < 2 && <div className={styles.stepLine} />}
            </div>
          )
        })}
      </div>

      {/* ── STEP 1: Group info ── */}
      {step === 1 && (
        <div>
          <h2 className={styles.heading}>Create New Bhishi</h2>
          <p className={styles.sub}>Enter the Bhishi name and amount per person</p>

          <div className="form-group">
            <label className="form-label">Bhishi Name *</label>
            <input className="form-input" placeholder="e.g. Office Bhishi 2026" value={form.bhishiName} onChange={setF('bhishiName')} />
          </div>
          <div className="form-group">
            <label className="form-label">Amount per Person (₹) *</label>
            <input className="form-input" type="number" placeholder="5000" min="100" value={form.amount} onChange={setF('amount')} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input className="form-input" type="date" value={form.startDate} onChange={setF('startDate')} />
            </div>
            <div className="form-group">
              <label className="form-label">Draw Day of Month *</label>
              <input className="form-input" type="number" min="1" max="28" value={form.drawDay} onChange={setF('drawDay')} />
            </div>
          </div>
          <Button variant="primary" size="lg" fullWidth onClick={() => goStep(2)}>
            Next: members →
          </Button>
        </div>
      )}

      {/* ── STEP 2: Members ── */}
      {step === 2 && (
        <div>
          <h2 className={styles.heading}>Add Group Members</h2>
          <p className={styles.sub}>Row 1 is you, the creator. Tick <strong>Admin</strong> for anyone else who may run the draw. Members = Bhishi months.</p>

          <div className={styles.memberList}>
            {members.map((m, idx) => (
              <div key={m.key} className={styles.memberRow}>
                <div className={styles.memberNum}>{idx + 1}</div>
                <input
                  className="form-input"
                  placeholder={idx === 0 ? 'Your name' : 'Full name'}
                  value={m.name}
                  onChange={(e) => updateMember(m.key, 'name', e.target.value)}
                />
                <input
                  className="form-input"
                  type="email"
                  placeholder="Email"
                  value={m.email}
                  onChange={(e) => updateMember(m.key, 'email', e.target.value)}
                />
                <input
                  className="form-input"
                  type="tel"
                  inputMode="tel"
                  placeholder="Phone (optional)"
                  value={m.phone}
                  onChange={(e) => updateMember(m.key, 'phone', e.target.value)}
                />
                <label className={styles.adminCheck} title={idx === 0 ? 'The creator is always an admin' : 'Admins can run the draw'}>
                  <input
                    type="checkbox"
                    checked={idx === 0 || m.isAdmin}
                    disabled={idx === 0}
                    onChange={(e) => updateMember(m.key, 'isAdmin', e.target.checked)}
                  />
                  Admin
                </label>
                <button className={styles.removeBtn} onClick={() => removeMember(m.key)} title="Remove" disabled={idx === 0}>✕</button>
              </div>
            ))}
          </div>

          <button className={styles.addMemberBtn} onClick={addMember}>
            <span>＋</span> Add Member
          </button>

          <div className="wa-note mt-4">
            Each member is emailed their own private link and personal Bhishi code. Only admins see the draw button.
          </div>

          <div className={styles.stepActions}>
            <Button variant="secondary" size="md" onClick={() => setStep(1)}>← Back</Button>
            <Button variant="primary" size="md" style={{ flex: 2 }} onClick={() => goStep(3)}>Review Group →</Button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Review ── */}
      {step === 3 && (
        <div>
          <h2 className={styles.heading}>Review &amp; Confirm</h2>
          <p className={styles.sub}>Everything looks good? Let's launch your Bhishi!</p>

          <div className={styles.reviewCard}>
            <div className={styles.reviewTop}>
              <div>
                <div className={styles.reviewGroupName}>{form.bhishiName}</div>
                <div className={styles.reviewMeta}>
                  Created by <strong>{members[0]?.name}</strong> · Draw on <strong>{form.drawDay}{nth(Number(form.drawDay))}</strong> · First draw <strong>{firstDraw}</strong>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className={styles.amountBig}>₹{amount.toLocaleString('en-IN')}</div>
                <div className={styles.amountLabel}>per person / month</div>
                <div className={styles.poolLabel}>Pool: ₹{totalPool.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

            <div className={styles.memberGrid}>
              {members.map((m, i) => (
                <div key={m.key} className={styles.memberChip}>
                  <div className="avatar" style={{ width: 30, height: 30, fontSize: '.72rem' }}>
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: '.84rem', fontWeight: 600 }}>
                      {m.name}{(i === 0 || m.isAdmin) && <span className={styles.adminMark}>Admin</span>}
                    </div>
                    <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>{m.email}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="wa-note" style={{ marginTop: 14 }}>
              {members.length} invite emails go out automatically, each with that member’s private link and Bhishi code.
            </div>
          </div>

          {verifying ? (
            <form onSubmit={handleVerify} className="form-group" style={{ marginTop: 16 }}>
              <label className="form-label">Enter the code we sent to {creatorEmail}</label>
              <input
                className="form-input" inputMode="numeric" maxLength={10} placeholder="Code from your email" autoFocus
                value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                style={{ letterSpacing: '.3em', textAlign: 'center', fontWeight: 700 }}
              />
              <div className={styles.stepActions}>
                <Button variant="secondary" size="md" type="button" onClick={() => setVerifying(false)}>← Back</Button>
                <Button variant="primary" size="md" style={{ flex: 2 }} type="submit" loading={loading}>
                  Verify &amp; create
                </Button>
              </div>
            </form>
          ) : (
            <div className={styles.stepActions}>
              <Button variant="secondary" size="md" onClick={() => setStep(2)}>← Back</Button>
              <Button
                variant="primary" size="md"
                style={{ flex: 2 }}
                loading={loading}
                onClick={handleCreate}
              >
                Create &amp; send invites
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

