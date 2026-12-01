/**
 * functions/api/send-email.js – Cloudflare Pages Function (POST /api/send-email)
 *
 * Sends Bhishi emails (invite, reminder, winner) through Brevo.
 * The browser never supplies a recipient, subject or body: it names a group and
 * an email kind, and this function checks the caller and builds the email itself.
 *
 *   POST { kind: 'invite' | 'reminder', groupId, memberId? }   (memberId omitted = everyone)
 *   POST { kind: 'winner', groupId, monthIndex }
 *   Authorization: Bearer <the caller's Supabase access token>
 *
 * Rules: the caller must be an admin of the group. Each member gets at most
 * 3 invites and 1 reminder a day, winner emails go out once per draw, and a
 * group sends at most 200 emails a day.
 *
 * Login codes are not sent here: Supabase Auth emails those itself.
 *
 * Set in Cloudflare Pages → Settings → Variables and Secrets:
 *   BREVO_API_KEY              (secret) Brevo → SMTP & API → API Keys
 *   SUPABASE_SERVICE_ROLE_KEY  (secret) Supabase → Project Settings → API
 *   SUPABASE_URL               e.g. https://abcd.supabase.co
 *   SENDER_EMAIL               a sender you verified in Brevo
 *   SENDER_NAME                e.g. BhishiPay
 *   APP_URL                    e.g. https://numnesthub.com/bhishi (links in emails)
 */
import { buildInviteEmail, buildReminderEmail, buildWinnerEmail } from '../_shared/emails.js'

const LIMITS = { invite: 3, reminder: 1, groupPerDay: 200 }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

const oneLine = (s) => String(s).replace(/[\r\n]+/g, ' ').trim()

function sameOrigin(request) {
  const origin = request.headers.get('Origin')
  if (!origin) return false
  try { return new URL(origin).host === new URL(request.url).host } catch { return false }
}

// Supabase REST call. With `token` it runs as that user (RLS applies); without, as the service role.
async function sb(env, path, { method = 'GET', body, token } = {}) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }
  if (token) headers.Authorization = `Bearer ${token}`
  else if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}` // legacy JWT-style service key
  const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}${path}`, { method, headers, body: body && JSON.stringify(body) })
  if (!res.ok) throw new Error(`Supabase ${res.status}`)
  return res.status === 204 ? null : res.json().catch(() => null)
}

const one = (x) => (Array.isArray(x) ? x[0] : x) || {}

async function loadGroup(env, groupId) {
  const rows = await sb(env, `/rest/v1/groups?id=eq.${groupId}&select=*,members(*,member_secrets(token,code)),draws(month_index,member_id)`)
  const g = rows?.[0]
  if (!g) return null
  return {
    id: g.id, name: g.name, adminName: g.admin_name, amount: g.amount, drawDay: g.draw_day,
    startDate: g.start_date, currentMonth: g.current_month ?? 0, draws: g.draws || [],
    members: (g.members || []).sort((a, b) => a.position - b.position).map((m) => ({
      id: m.id, name: m.name, email: m.email,
      token: one(m.member_secrets).token, code: one(m.member_secrets).code,
    })),
  }
}

async function sendViaBrevo(env, member, { subject, text, html }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: env.SENDER_EMAIL, name: env.SENDER_NAME || 'BhishiPay' },
      to: [{ email: member.email, name: oneLine(member.name).slice(0, 100) }],
      subject: oneLine(subject).slice(0, 200),
      textContent: text,
      htmlContent: html,
    }),
  })
  if (!res.ok) throw new Error(`Brevo ${res.status}`)
}

export async function onRequestPost({ request, env }) {
  for (const k of ['BREVO_API_KEY', 'SENDER_EMAIL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_URL']) {
    if (!env[k]) return json({ error: 'Email is not configured on the server' }, 501)
  }
  if (!sameOrigin(request)) return json({ error: 'Forbidden' }, 403)

  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'Sign in first' }, 401)

  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request' }, 400) }
  const { kind, groupId, memberId, monthIndex } = body || {}
  if (!['invite', 'reminder', 'winner'].includes(kind) || !UUID.test(groupId || '') || (memberId != null && !UUID.test(memberId))) {
    return json({ error: 'Invalid request' }, 400)
  }

  try {
    // Who is calling, and are they an admin of this group? (checked by the database as that user)
    const isAdmin = await sb(env, '/rest/v1/rpc/is_admin', { method: 'POST', token, body: { p_group: groupId } }).catch(() => false)
    if (isAdmin !== true) return json({ error: 'Only an admin of this Bhishi can send its emails' }, 403)

    const group = await loadGroup(env, groupId)
    if (!group) return json({ error: 'Bhishi not found' }, 404)

    const since = new Date(Date.now() - 864e5).toISOString()
    const log = (await sb(env, `/rest/v1/email_log?group_id=eq.${groupId}&sent_at=gte.${since}&select=kind,recipient,ref`)) || []
    const usedToday = (kind2, email) => log.filter((l) => l.kind === kind2 && l.recipient === email).length

    let recipients, build, ref = ''
    if (kind === 'winner') {
      const draw = group.draws.find((d) => d.month_index === Number(monthIndex))
      if (!draw) return json({ error: 'No draw recorded for that month' }, 400)
      ref = String(draw.month_index)
      const already = (await sb(env, `/rest/v1/email_log?group_id=eq.${groupId}&kind=eq.winner&ref=eq.${ref}&select=recipient`)) || []
      const winner = group.members.find((m) => m.id === draw.member_id)
      recipients = group.members.filter((m) => !already.some((a) => a.recipient === m.email))
      build = (m) => buildWinnerEmail(env.APP_URL, group, winner, draw.month_index + 1, m)
    } else {
      recipients = memberId ? group.members.filter((m) => m.id === memberId) : group.members
      if (!recipients.length) return json({ error: 'Member not found' }, 404)
      build = (m) => (kind === 'invite' ? buildInviteEmail : buildReminderEmail)(env.APP_URL, group, m)
    }

    const sent = [], failed = [], skipped = []
    let budget = LIMITS.groupPerDay - log.length
    for (const m of recipients) {
      if (budget <= 0 || (kind !== 'winner' && usedToday(kind, m.email) >= LIMITS[kind])) { skipped.push(m.name); continue }
      try {
        await sendViaBrevo(env, m, build(m))
        await sb(env, '/rest/v1/email_log', { method: 'POST', body: { group_id: groupId, kind, recipient: m.email, ref } })
        sent.push(m.name); budget--
      } catch (err) {
        console.error('send-email', kind, err.message)
        failed.push(m.name)
      }
    }
    return json({ ok: true, sent, failed, skipped })
  } catch (err) {
    console.error('send-email', err.message)
    return json({ error: 'Could not send emails right now' }, 502)
  }
}
