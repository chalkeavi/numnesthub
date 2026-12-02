/* src/components/bhishi/DeleteGroupModal.jsx
   The person who created a Bhishi deletes it: "are you sure", then a fresh
   code to their email, then the delete. The database checks again that the
   caller is the creator and verified a code in the last 10 minutes. */
import { useState } from 'react'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db } from '@/lib/db.js'
import { requestOtp, verifyOtp } from '@/lib/otp.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './MembersTable.module.css'

export function DeleteGroupModal({ group, viewer, onClose, onDeleted }) {
  const toast = useAppStore((s) => s.toast)
  const [step, setStep]   = useState('confirm') // confirm | code
  const [typed, setTyped] = useState('')
  const [code, setCode]   = useState('')
  const [busy, setBusy]   = useState(false)
  const [error, setError] = useState('')
  const email = viewer.email

  const sendCode = async () => {
    setBusy(true); setError('')
    try {
      const { testCode } = await requestOtp(email, { anyEmail: true })
      toast(testCode ? `Test mode, no email sent. Your code is ${testCode}` : `We sent a code to ${email}.`, 'success')
      setStep('code')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  const confirmDelete = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      if (!(await verifyOtp(email, code))) { setError('Wrong or expired code.'); return }
      await db.deleteGroup(group.id)
      onDeleted()
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return (
    <Modal open onClose={onClose} title="Delete this Bhishi?" maxWidth={460}
      subtitle={step === 'confirm'
        ? `“${group.name}” will be deleted for all ${group.members.length} members. Once deleted, it can’t come back.`
        : `Enter the code we sent to ${email} to confirm.`}>
      {step === 'confirm' ? (
        <div>
          <div className="form-group">
            <label className="form-label" htmlFor="del-name">Type the Bhishi name to confirm</label>
            <input id="del-name" className="form-input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={group.name} autoFocus />
          </div>
          {!email && <p className="text-sm" style={{ color: 'var(--danger)' }}>Add your email in Edit profile first, so we can send you a code.</p>}
          {error && <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}
          <div className={styles.modalActions}>
            <Button variant="secondary" size="md" onClick={onClose}>Cancel</Button>
            <Button variant="danger" size="md" loading={busy} style={{ flex: 2 }}
              disabled={!email || typed.trim().toLowerCase() !== group.name.trim().toLowerCase()} onClick={sendCode}>
              Yes, email me a code
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={confirmDelete}>
          <div className="form-group">
            <label className="form-label" htmlFor="del-code">Code from your email</label>
            <input id="del-code" className="form-input" inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus
              style={{ fontFamily: 'var(--font-mono)', fontSize: '1.3rem', letterSpacing: '.25em', textAlign: 'center', fontWeight: 700 }}
              value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError('') }} />
          </div>
          {error && <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}
          <div className={styles.modalActions}>
            <Button variant="secondary" size="md" onClick={onClose}>Cancel</Button>
            <Button variant="danger" size="md" type="submit" loading={busy} disabled={code.length < 6} style={{ flex: 2 }}>Delete for everyone</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
