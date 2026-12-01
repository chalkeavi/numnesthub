/**
 * src/lib/email.js
 *
 * Email notifications.
 *
 * With Supabase and VITE_EMAIL_ENDPOINT (/api/send-email): the browser asks the
 * server to send an email *kind* for a group. The server checks the caller is an
 * admin, picks the recipients from the database and builds the email itself.
 * Otherwise (demo mode): emails are saved to localStorage ("bhishi_emails").
 */
import { supabase, isSupabaseEnabled } from './supabase.js'
import {
  buildInviteEmail, buildReminderEmail, buildWinnerEmail, buildOtpEmail, memberLink as linkFor,
} from '../../../functions/_shared/emails.js'

const ENDPOINT = import.meta.env.VITE_EMAIL_ENDPOINT
const APP_URL  = (import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, '') +
  import.meta.env.BASE_URL.replace(/\/$/, '')

export const isEmailConfigured = isSupabaseEnabled && !!ENDPOINT

// Personal, unguessable link for one member
export const memberLink = (group, member) => linkFor(APP_URL, group, member)

// ── Demo mode: local test outbox ──────────────────────
function saveToTestOutbox(to, { subject, text }) {
  const key = 'bhishi_emails'
  const all = JSON.parse(localStorage.getItem(key) || '[]')
  all.unshift({ to, subject, text, createdAt: new Date().toISOString() })
  localStorage.setItem(key, JSON.stringify(all.slice(0, 100)))
}

function toOutbox(members, build) {
  for (const m of members) saveToTestOutbox(m.email, build(m))
  return []
}

export const saveOtpToOutbox = (email, code) => saveToTestOutbox(email, buildOtpEmail(code))

// ── Server: /api/send-email ───────────────────────────
// Returns the names of members whose email failed or was held back by a daily limit
async function askServer(payload) {
  const { data } = await supabase.auth.getSession()
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token || ''}` },
    body: JSON.stringify(payload),
  })
  const out = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(out.error || `Email failed (${res.status})`)
  return [...(out.failed || []), ...(out.skipped || [])]
}

// member omitted = everyone in the group
export const sendInvites = async (group, member) =>
  isEmailConfigured
    ? askServer({ kind: 'invite', groupId: group.id, memberId: member?.id })
    : toOutbox(member ? [member] : group.members, (m) => buildInviteEmail(APP_URL, group, m))

export const sendReminders = async (group, member) =>
  isEmailConfigured
    ? askServer({ kind: 'reminder', groupId: group.id, memberId: member?.id })
    : toOutbox(member ? [member] : group.members, (m) => buildReminderEmail(APP_URL, group, m))

export const sendWinnerEmails = async (group, winner, monthNum) =>
  isEmailConfigured
    ? askServer({ kind: 'winner', groupId: group.id, monthIndex: monthNum - 1 })
    : toOutbox(group.members, (m) => buildWinnerEmail(APP_URL, group, winner, monthNum, m))
