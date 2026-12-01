/* src/components/bhishi/LoginModal.jsx */
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db, session, normEmail, isGroupActive } from '@/lib/db.js'
import { requestOtp, verifyOtp, codeSentMessage } from '@/lib/otp.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './LoginModal.module.css'


// Steps: 'choose' → 'code' | 'email' → 'otp' → 'pick'
export function LoginModal({ open, onClose }) {
  const navigate = useNavigate()
  const toast = useAppStore((s) => s.toast)

  const [step, setStep]       = useState('choose')
  const [code, setCode]       = useState('')
  const [email, setEmail]     = useState('')
  const [otp, setOtp]         = useState('')
  const [groups, setGroups]   = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) {
      setStep('choose'); setCode(''); setOtp(''); setGroups([])
      setEmail(localStorage.getItem('bhishi_last_email') || '')
    }
  }, [open])

  const go = (groupId) => {
    onClose?.()
    navigate(`/dashboard/${groupId}`)
  }

  const run = async (fn) => {
    setLoading(true)
    try { await fn() } catch (err) { toast(err.message, 'error') } finally { setLoading(false) }
  }

  const handleCode = (e) => {
    e.preventDefault()
    run(async () => {
      const found = await db.findByCode(code)
      if (!found) { toast('That Bhishi code was not found. Check the invite email.', 'error'); return }
      session.set(found.group.id, found.member.token)
      toast(`Welcome, ${found.member.name}!`, 'success')
      go(found.group.id)
    })
  }

  const handleSendOtp = (e) => {
    e?.preventDefault()
    run(async () => {
      const { testCode } = await requestOtp(email)
      toast(testCode ? `Test mode, no email sent. Your code is ${testCode}` : codeSentMessage(email), 'success')
      setStep('otp')
    })
  }

  const handleVerify = (e) => {
    e.preventDefault()
    run(async () => {
      if (!(await verifyOtp(email, otp))) { toast('Wrong or expired code', 'error'); return }
      const found = await db.getGroupsByEmail(email)
      session.setForEmail(found, email)
      if (!found.length) { toast('This email is not in any Bhishi yet. Ask your admin which email they added.', 'warn'); return }
      if (found.length === 1) go(found[0].id)
      else { setGroups(found); setStep('pick') }
    })
  }

  const titles = {
    choose: ['Open your Bhishi', 'Use your personal Bhishi code, or log in with your email.'],
    code:   ['Enter your Bhishi code', 'It is in your invite email, e.g. K7MQ-3XPA.'],
    email:  ['Log in with email', "We'll email you a 6-digit one-time code."],
    otp:    ['Check your inbox', `Enter the 6-digit code sent to ${email}.`],
    pick:   ['Your Bhishis', `${groups.length} groups use ${email}. Pick one.`],
  }

  return (
    <Modal open={open} onClose={onClose} title={titles[step][0]} subtitle={titles[step][1]} maxWidth={460}>
      {step === 'choose' && (
        <div className={styles.choices}>
          <button type="button" className={styles.choice} onClick={() => setStep('code')}>
            <span className={styles.choiceKicker}>Fastest</span>
            <span className={styles.choiceTitle}>I have a Bhishi code</span>
            <span className={styles.choiceText}>Type the 8-character code from your invite.</span>
          </button>
          <button type="button" className={styles.choice} onClick={() => setStep('email')}>
            <span className={styles.choiceKicker}>Lost the code?</span>
            <span className={styles.choiceTitle}>Log in with my email</span>
            <span className={styles.choiceText}>We send a one-time code. Shows every Bhishi you are in.</span>
          </button>
        </div>
      )}

      {step === 'code' && (
        <form onSubmit={handleCode}>
          <div className="form-group">
            <input
              className={`form-input ${styles.codeInput}`}
              placeholder="XXXX-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              autoFocus
            />
          </div>
          <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>Open my Bhishi</Button>
          <button type="button" className={styles.back} onClick={() => setStep('choose')}>← Other ways to log in</button>
        </form>
      )}

      {step === 'email' && (
        <form onSubmit={handleSendOtp}>
          <div className="form-group">
            <input
              className="form-input" type="email" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} autoFocus
            />
          </div>
          <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>Email me a code</Button>
          <button type="button" className={styles.back} onClick={() => setStep('choose')}>← Other ways to log in</button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleVerify}>
          <div className="form-group">
            <input
              className={`form-input ${styles.codeInput}`} inputMode="numeric" maxLength={6} placeholder="000000"
              value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} autoFocus
            />
          </div>
          <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>Verify &amp; continue</Button>
          <button type="button" className={styles.back} onClick={handleSendOtp} disabled={loading}>Resend code</button>
        </form>
      )}

      {step === 'pick' && (
        <div className={styles.groupList}>
          {groups.map((g) => {
            const me = g.members.find((m) => m.email === normEmail(email))
            const active = isGroupActive(g)
            return (
              <button key={g.id} type="button" className={styles.groupItem} onClick={() => go(g.id)}>
                <div className={styles.groupInfo}>
                  <div className={styles.groupName}>
                    {g.name}
                    {me?.isAdmin && <span className={styles.adminTag}>Admin</span>}
                  </div>
                  <div className={styles.groupMeta}>
                    ₹{Number(g.amount).toLocaleString('en-IN')}/mo · {g.members.length} members
                  </div>
                </div>
                <span className={active ? styles.active : styles.inactive}>{active ? 'Active' : 'Inactive'}</span>
              </button>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
