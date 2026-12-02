/* src/components/bhishi/MembersTable.jsx
   Members list. Everyone sees name, status and won month. Only admins see
   emails and phones (the database returns them only to admins), can add
   members until the first winner is drawn, and edit any member at any time. */
import { useState } from 'react'
import { Badge }  from '@/components/ui/Badge.jsx'
import { Modal }  from '@/components/ui/Modal.jsx'
import { Button } from '@/components/ui/Button.jsx'
import { db, normEmail, labelProblem } from '@/lib/db.js'
import { sendInvites, isEmailConfigured } from '@/lib/email.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './MembersTable.module.css'

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim())
const EMPTY = { name: '', email: '', phone: '', isAdmin: false }

export function MembersTable({ group, viewer, onChanged }) {
  const toast = useAppStore((s) => s.toast)
  const [editing, setEditing] = useState(null) // null | 'new' | member
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)

  const isAdmin  = !!viewer?.isAdmin
  const started  = Object.keys(group.winners || {}).length > 0
  const isFirst  = editing && editing !== 'new' && editing.id === group.members[0]?.id
  const isSelf   = editing && editing !== 'new' && editing.id === viewer?.id

  const wonMap = {}
  for (const [monthIdx, memberId] of Object.entries(group.winners || {})) {
    wonMap[memberId] = Number(monthIdx) + 1
  }

  const open = (m) => {
    setEditing(m)
    setForm(m === 'new' ? EMPTY : { name: m.name, email: m.email, phone: m.phone || '', isAdmin: !!m.isAdmin })
  }
  const close = () => { setEditing(null); setForm(EMPTY) }
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: k === 'isAdmin' ? e.target.checked : e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    const problem = labelProblem(form.name, 'Name')
    if (problem) { toast(problem, 'warn'); return }
    if (!isEmail(form.email)) { toast('Enter a valid email address', 'warn'); return }
    setSaving(true)
    try {
      const adding = editing === 'new'
      const emailChanged = !adding && normEmail(form.email) !== editing.email
      const { group: updated, member } = adding
        ? await db.addMember(group.id, form)
        : await db.updateMember(group.id, editing.id, form)

      // New members, and members with a new email, get their invite (link + Bhishi code)
      let note = ''
      if (adding || emailChanged) {
        const failed = await sendInvites(updated, member).catch(() => ['x'])
        note = failed.length
          ? ' The invite email could not be sent; use Invite under Email Members.'
          : isEmailConfigured ? ` Invite sent to ${member.email}.` : ' Invite saved to the test outbox.'
      }
      toast(`${adding ? `${member.name} added.` : 'Details saved.'}${note}`, 'success')
      close()
      onChanged?.()
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card">
      <div className="card-title">
        Group Members
        <span className="card-title-meta">{group.members.length} members</span>
      </div>

      {isAdmin && (
        <div className={styles.adminBar}>
          {started ? (
            <p className="text-xs text-muted">The Bhishi has started, so no new members can join. You can still edit details.</p>
          ) : (
            <>
              <p className="text-xs text-muted">Forgot someone? You can add members until the first winner is drawn.</p>
              <button type="button" className={styles.addBtn} onClick={() => open('new')}>＋ Add member</button>
            </>
          )}
        </div>
      )}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Member</th>
              {isAdmin && <th>Contact</th>}
              <th>Status</th>
              <th>Won Month</th>
              {isAdmin && <th aria-label="Edit" />}
            </tr>
          </thead>
          <tbody>
            {group.members.map((m) => {
              const wonMonth = wonMap[m.id]
              return (
                <tr key={m.id}>
                  <td>
                    <div className={styles.nameCell}>
                      <div className="avatar">{m.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <span className={styles.memberName}>{m.name}</span>
                        {m.isAdmin && <span className={styles.adminPill}>Admin</span>}
                      </div>
                    </div>
                  </td>
                  {isAdmin && (
                    <td className="text-muted">{m.email}{m.phone && <><br /><span className="text-xs">{m.phone}</span></>}</td>
                  )}
                  <td>
                    {wonMonth ? <Badge variant="green">✓ Won</Badge> : <Badge variant="gray">Pending</Badge>}
                  </td>
                  <td className={wonMonth ? 'font-semi text-success' : 'text-muted'}>
                    {wonMonth ? `Month ${wonMonth}` : '—'}
                  </td>
                  {isAdmin && (
                    <td>
                      <button type="button" className={styles.editBtn} onClick={() => open(m)} aria-label={`Edit ${m.name}`} title={`Edit ${m.name}`}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={!!editing}
        onClose={close}
        title={editing === 'new' ? 'Add a member' : `Edit ${editing?.name || ''}`}
        subtitle={editing === 'new'
          ? 'They get an invite email with their personal link and Bhishi code. The Bhishi gets one more month.'
          : 'Change their name, email or contact number. A new email gets a fresh invite.'}
        maxWidth={460}
      >
        <form onSubmit={save}>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-name">Name *</label>
            <input id="mem-name" className="form-input" value={form.name} onChange={setF('name')} autoFocus maxLength={60} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-email">Email *</label>
            <input id="mem-email" className="form-input" type="email" value={form.email} onChange={setF('email')} />
            {isSelf && <p className="text-xs text-muted" style={{ marginTop: 6 }}>If you change your own email, log in again with the new one.</p>}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-phone">Contact number (optional)</label>
            <input id="mem-phone" className="form-input" type="tel" inputMode="tel" value={form.phone} onChange={setF('phone')} />
          </div>
          <label className={styles.adminCheck} title={isFirst ? 'The creator is always an admin' : 'Admins can run the draw'}>
            <input type="checkbox" checked={isFirst || form.isAdmin} disabled={isFirst} onChange={setF('isAdmin')} />
            Admin (can run the draw and edit members)
          </label>
          <div className={styles.modalActions}>
            <Button variant="secondary" size="md" type="button" onClick={close}>Cancel</Button>
            <Button variant="primary" size="md" type="submit" loading={saving} style={{ flex: 2 }}>
              {editing === 'new' ? 'Add & send invite' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
