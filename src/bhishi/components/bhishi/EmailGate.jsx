/* src/components/bhishi/EmailGate.jsx
   Locked-group screen: a member proves who they are with an emailed code,
   even when they arrive through their personal link. */
import { useState } from 'react'
import { Button } from '@/components/ui/Button.jsx'
import { db, session } from '@/lib/db.js'
import { requestOtp, verifyOtp, isEmail, codeSentMessage } from '@/lib/otp.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './EmailGate.module.css'

export function EmailGate({ group, greetName, onDone }) {
  const { toast, openLoginModal } = useAppStore()
  const [step, setStep]       = useState('email')
  const [email, setEmail]     = useState('')
  const [otp, setOtp]         = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const sendCode = async (e) => {
    e?.preventDefault()
    setError('')
    if (!isEmail(email)) { setError('Enter a valid email address.'); return }
    setLoading(true)
    try {
      // Same reply for every address, so the gate can't be used to test who is a member
      const { testCode } = await requestOtp(email)
      toast(testCode ? `Test mode, no email sent. Your code is ${testCode}` : codeSentMessage(email), 'success')
      setStep('otp')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const verify = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (!(await verifyOtp(email, otp))) { setError('Wrong or expired code.'); return }
      // The email is proven now, so it is safe to say whether it belongs here
      const mine = await db.getGroupsByEmail(email)
      session.setForEmail(mine, email)
      if (!mine.some((g) => g.id === group.id)) {
        setError('This email is not part of this Bhishi. Ask the admin which email they added.')
        setStep('email'); setOtp('')
        return
      }
      onDone()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`card ${styles.gate}`}>
      <p className={styles.kicker}>Members only</p>
      <h1>{greetName ? `Hi ${greetName.split(' ')[0]}` : group.name}</h1>
      <p className="text-sm text-muted">
        {step === 'email'
          ? `To open ${greetName ? `“${group.name}”` : 'this Bhishi'}, enter the email your admin added. We’ll send you a login code.`
          : `Enter the code we sent to ${email}.`}
      </p>

      {step === 'email' ? (
        <form onSubmit={sendCode} className={styles.form}>
          <input
            className="form-input" type="email" placeholder="you@example.com" autoFocus
            value={email} onChange={(e) => { setEmail(e.target.value); setError('') }}
          />
          {error && <p className={styles.error}>{error}</p>}
          <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>Email me a code</Button>
        </form>
      ) : (
        <form onSubmit={verify} className={styles.form}>
          <input
            className={`form-input ${styles.code}`} inputMode="numeric" maxLength={10} placeholder="Code from your email" autoFocus
            value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setError('') }}
          />
          {error && <p className={styles.error}>{error}</p>}
          <Button type="submit" variant="primary" size="md" fullWidth loading={loading}>Verify &amp; open</Button>
          <button type="button" className={styles.link} onClick={() => { setStep('email'); setOtp('') }}>
            Use a different email
          </button>
        </form>
      )}

      {step === 'email' && (
        <button type="button" className={styles.link} onClick={openLoginModal}>I have a Bhishi code instead</button>
      )}
    </div>
  )
}
