/* src/components/bhishi/RemindersCard.jsx */
import { useState } from 'react'
import { sendInvites, sendReminders, isEmailConfigured } from '@/lib/email.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './RemindersCard.module.css'

// Admin-only: email a member their invite again, or a payment reminder
export function RemindersCard({ group }) {
  const toast = useAppStore((s) => s.toast)
  const [busy, setBusy] = useState(null)

  const send = async (member, kind) => {
    setBusy(member.id + kind)
    try {
      const notSent = await (kind === 'invite' ? sendInvites : sendReminders)(group, member)
      if (notSent.length) toast(`Not sent to ${member.name}: failed, or the daily limit for this email is reached`, 'warn')
      else toast(
        `📧 ${kind === 'invite' ? 'Invite' : 'Reminder'} ${isEmailConfigured ? 'sent' : 'saved (test mode)'} for ${member.name}`,
        'success',
      )
    } catch (err) {
      toast('Email failed: ' + err.message, 'error')
    } finally {
      setBusy(null)
    }
  }

  const remindAll = async () => {
    setBusy('all')
    try {
      const notSent = await sendReminders(group)
      toast(
        notSent.length
          ? `Not sent to ${notSent.join(', ')} (failed, or already reminded today)`
          : `📧 Reminders ${isEmailConfigured ? 'sent' : 'saved (test mode)'} to all members`,
        notSent.length ? 'warn' : 'success',
      )
    } catch (err) {
      toast('Email failed: ' + err.message, 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="card">
      <div className="card-title">
        Email Members
        <span className="card-title-meta">{group.members.length} members</span>
      </div>

      <div className={styles.list}>
        {group.members.map((m) => (
          <div key={m.id} className={styles.item}>
            <div className="avatar" style={{ width: 32, height: 32, fontSize: '.72rem' }}>
              {m.name.charAt(0).toUpperCase()}
            </div>
            <div className={styles.info}>
              <div className={styles.name}>{m.name}</div>
              <div className={styles.sub}>{m.email || 'no email'}</div>
            </div>
            <button className={styles.btn} disabled={!!busy} onClick={() => send(m, 'invite')}>Invite</button>
            <button className={styles.btn} disabled={!!busy} onClick={() => send(m, 'remind')}>Remind</button>
          </div>
        ))}
      </div>
      <button className={styles.btn} style={{ width: '100%', marginTop: 12, padding: 9 }} disabled={!!busy} onClick={remindAll}>
        {busy === 'all' ? 'Sending…' : '📧 Remind everyone'}
      </button>
    </div>
  )
}
