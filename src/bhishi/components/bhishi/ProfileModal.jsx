/* src/components/bhishi/ProfileModal.jsx
   Any member edits their own name, email and phone in this Bhishi.
   The database lets a member change only their own row (update_my_profile). */
import { useState } from 'react'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db, normEmail, labelProblem } from '@/lib/db.js'
import { isEmail } from '@/lib/otp.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './MembersTable.module.css'

export function ProfileModal({ group, viewer, onClose, onSaved }) {
  const toast = useAppStore((s) => s.toast)
  const [form, setForm]     = useState({ name: viewer.name, email: viewer.email || '', phone: viewer.phone || '' })
  const [saving, setSaving] = useState(false)
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const emailChanged = normEmail(form.email) !== normEmail(viewer.email)

  const save = async (e) => {
    e.preventDefault()
    const problem = labelProblem(form.name, 'Name')
    if (problem) { toast(problem, 'warn'); return }
    if (!isEmail(form.email)) { toast('Enter a valid email address', 'warn'); return }
    setSaving(true)
    try {
      await db.updateMyProfile(group.id, form)
      toast(emailChanged
        ? 'Profile saved. Next time, log in with your new email or your Bhishi code.'
        : 'Profile saved.', 'success')
      onClose()
      onSaved?.()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Your profile"
      subtitle={`Your details in ${group.name}. Only you and the admins can see your email and phone.`}
      maxWidth={460}
    >
      <form onSubmit={save}>
        <div className="form-group">
          <label className="form-label" htmlFor="me-name">Name *</label>
          <input id="me-name" className="form-input" value={form.name} onChange={setF('name')} autoFocus maxLength={60} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="me-email">Email *</label>
          <input id="me-email" className="form-input" type="email" value={form.email} onChange={setF('email')} />
          {emailChanged && (
            <p className="text-xs text-muted" style={{ marginTop: 6 }}>
              After saving, log in with the new email. Your Bhishi code keeps working.
            </p>
          )}
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="me-phone">Contact number (optional)</label>
          <input id="me-phone" className="form-input" type="tel" inputMode="tel" value={form.phone} onChange={setF('phone')} />
        </div>
        <div className={styles.modalActions}>
          <Button variant="secondary" size="md" type="button" onClick={onClose}>Cancel</Button>
          <Button variant="primary" size="md" type="submit" loading={saving} style={{ flex: 2 }}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
