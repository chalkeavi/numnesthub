/**
 * functions/_shared/emails.js
 *
 * Branded HTML for BhishiPay emails, in the NumNestHub theme:
 * cool-gray background, white card, ocean-teal → blue gradient, Plus Jakarta Sans.
 * Email clients ignore most CSS, so everything is tables + inline styles,
 * with web-safe fallbacks (Georgia, Helvetica, Courier) behind the brand fonts.
 *
 * Shared by the browser (test outbox in demo mode) and the /api/send-email
 * function, which is the only place real emails are built and sent.
 */

// ── Dates ─────────────────────────────────────────────
export function nth(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}

// Draw date for month index i (0-based): the first draw day on or after the
// start date, then one month later for each following month.
// Keep in sync with public.draw_date() in supabase/migrations/001_initial.sql.
export function drawDateFor(group, i) {
  const start = new Date(`${group.startDate}T00:00:00`)
  const d = new Date(start.getFullYear(), start.getMonth(), Number(group.drawDay))
  if (d < start) d.setMonth(d.getMonth() + 1)
  d.setMonth(d.getMonth() + i)
  return d
}

export const fmtDate = (d) =>
  d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

// ── HTML building blocks ──────────────────────────────

const C = {
  paper: '#f3f6f9', card: '#ffffff', ink: '#0f2233', ink2: '#44586b', muted: '#6f8293',
  teal: '#0b7f9c', tealDeep: '#0f2233', line: '#dde5ec', gold: '#0e9aa7', goldLt: '#e3f4f7', goldDk: '#0b6f7c',
}
const GRAD  = 'linear-gradient(135deg,#0ea5b7 0%,#2563eb 100%)'
const SANS  = "'Plus Jakarta Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif"
const SERIF = SANS // headings use the same family, heavier weight
const MONO  = "'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, 'Courier New', monospace"

// Escape anything a user typed (names, group names) before putting it in HTML
export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export const kicker = (text) =>
  `<p style="margin:0 0 10px;font-family:${MONO};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.teal};">${esc(text)}</p>`

export const heading = (html) =>
  `<h1 style="margin:0 0 14px;font-family:${SERIF};font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-0.5px;color:${C.ink};">${html}</h1>`

export const para = (html) =>
  `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink2};">${html}</p>`

// Ledger-style facts table: [[label, value], ...]
export const ledger = (rows) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;border:1px solid ${C.line};border-radius:12px;background:#f6f9fb;padding:0 16px;">
    ${rows.map(([k, v], i) => `
      <tr>
        <td style="padding:11px 0;${i ? `border-top:1px solid ${C.line};` : ''}font-family:${SANS};font-size:13px;color:${C.muted};">${esc(k)}</td>
        <td align="right" style="padding:11px 0;${i ? `border-top:1px solid ${C.line};` : ''}font-family:${MONO};font-size:14px;font-weight:700;color:${C.ink};">${esc(v)}</td>
      </tr>`).join('')}
  </table>`

// Primary call-to-action button (bulletproof table button)
export const button = (href, label) => `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;">
    <tr><td style="background:${C.teal};background-image:${GRAD};border-radius:999px;">
      <a href="${esc(href)}" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">${esc(label)} &rarr;</a>
    </td></tr>
  </table>`

// Big monospace code in a stamped box (login codes, Bhishi codes)
export const codeBox = (code, caption) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;">
    <tr><td align="center" style="background:${C.goldLt};border:1px solid #bfe3e8;border-radius:14px;padding:18px 12px;">
      ${caption ? `<p style="margin:0 0 6px;font-family:${MONO};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.goldDk};">${esc(caption)}</p>` : ''}
      <p style="margin:0;font-family:${MONO};font-size:30px;font-weight:700;letter-spacing:6px;color:${C.ink};">${esc(code)}</p>
    </td></tr>
  </table>`

// Marigold prize stamp
export const stamp = (text) =>
  `<p style="margin:0 0 22px;"><span style="display:inline-block;padding:6px 14px;font-family:${MONO};font-size:20px;font-weight:700;color:${C.goldDk};background:${C.goldLt};border:1px solid #bfe3e8;border-radius:999px;">${esc(text)}</span></p>`

export const small = (html) =>
  `<p style="margin:0;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.muted};">${html}</p>`

/** Wrap body blocks in the branded shell. `preheader` is the inbox preview line. */
export function layout({ preheader = '', body }) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700;800&family=JetBrains+Mono:wght@700&display=swap" rel="stylesheet">
<title>BhishiPay</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};">
  <tr><td align="center" style="padding:32px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 4px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="width:32px;height:32px;border-radius:9px;background:${C.teal};background-image:${GRAD};text-align:center;font-family:${SANS};font-size:16px;font-weight:800;color:#ffffff;">&#8377;</td>
          <td style="padding-left:10px;font-family:${SANS};font-size:20px;font-weight:700;letter-spacing:-0.3px;color:${C.ink};">Bhishi<span style="font-weight:800;color:${C.teal};">Pay</span> <span style="font-size:13px;font-weight:500;color:${C.muted};">by NumNestHub</span></td>
        </tr></table>
      </td></tr>
      <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:16px;box-shadow:0 8px 24px -12px rgba(15,34,51,.18);padding:34px 32px 28px;">
        ${body}
      </td></tr>
      <tr><td style="padding:20px 6px 0;">
        ${small('BhishiPay · a ledger for savings circles. You get this email because a Bhishi admin added your address.')}
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`
}

// ── Templates (plain text + branded HTML) ─────────────
// appUrl: the app's base URL without a trailing slash, e.g. https://numnesthub.com/bhishi
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`

// Personal, unguessable link for one member
export const memberLink = (appUrl, group, member) =>
  `${appUrl}/dashboard/${group.id}?m=${member.token}`

export function buildInviteEmail(appUrl, group, member) {
  const link = memberLink(appUrl, group, member)
  const facts = [
    ['Monthly contribution', inr(group.amount)],
    ['Members', String(group.members.length)],
    ['Pot each month', inr(group.amount * group.members.length)],
    ['Draw date', `${group.drawDay}${nth(group.drawDay)} of every month`],
    ['First draw', fmtDate(drawDateFor(group, 0))],
  ]
  return {
    subject: `${group.adminName} added you to the Bhishi "${group.name}"`,
    text:
      `Hi ${member.name},\n\n` +
      `${group.adminName} has created the Bhishi "${group.name}" and added you.\n\n` +
      facts.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\n' +
      `Open your Bhishi (you'll confirm with a code sent to this email):\n${link}\n\n` +
      `Your Bhishi code: ${member.code}\n` +
      `(Or choose "Log in to an existing Bhishi" on the site and enter this code.)\n\n` +
      `– BhishiPay`,
    html: layout({
      preheader: `${group.adminName} added you to ${group.name}. Your Bhishi code is inside.`,
      body:
        kicker('You’re in') +
        heading(`${esc(group.adminName)} added you to <em style="font-weight:400;color:#0b7f9c;">${esc(group.name)}</em>`) +
        para(`Hi ${esc(member.name)}, here is your circle at a glance.`) +
        ledger(facts) +
        button(link, 'Open my Bhishi') +
        para('The link asks for this email and sends you a one-time code, so only you can get in. Or log in on the site with your personal Bhishi code:') +
        codeBox(member.code, 'Your Bhishi code') +
        small('Keep this code private. It opens the group as you.'),
    }),
  }
}

export function buildReminderEmail(appUrl, group, member) {
  const next = fmtDate(drawDateFor(group, group.currentMonth || 0))
  const link = memberLink(appUrl, group, member)
  return {
    subject: `Payment reminder – ${group.name}`,
    text:
      `Hi ${member.name},\n\n` +
      `The next draw of "${group.name}" is on ${next}.\n` +
      `Please pay your contribution of ${inr(group.amount)}.\n\n` +
      `Open your group:\n${link}\n\n` +
      `– BhishiPay`,
    html: layout({
      preheader: `Please pay ${inr(group.amount)} before the draw on ${next}.`,
      body:
        kicker('Payment reminder') +
        heading(`${esc(group.name)}`) +
        para(`Hi ${esc(member.name)}, the next draw is coming up. Please have your contribution ready.`) +
        ledger([['Your contribution', inr(group.amount)], ['Next draw', next]]) +
        button(link, 'Open my Bhishi'),
    }),
  }
}

// Winners so far, oldest first: [{ month (0-based), member }]
// Works with group.winners ({ month: memberId }, browser) or group.draws ([{ month_index, member_id }], server)
function winnersSoFar(group) {
  const pairs = group.draws
    ? group.draws.map((d) => [Number(d.month_index), d.member_id])
    : Object.entries(group.winners || {}).map(([m, id]) => [Number(m), id])
  return pairs
    .sort((a, b) => a[0] - b[0])
    .map(([month, id]) => ({ month, member: group.members.find((m) => m.id === id) }))
    .filter((w) => w.member)
}

// Email-safe progress bar (tables, no CSS gradients on the fill so every client draws it)
const progressBar = (done, total) => {
  const pct = Math.max(2, Math.round((done / Math.max(total, 1)) * 100))
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 6px;border-collapse:separate;">
    <tr>
      <td width="${pct}%" style="height:12px;background:${C.teal};border-radius:999px 0 0 999px;font-size:0;line-height:0;">&nbsp;</td>
      <td width="${100 - pct}%" style="height:12px;background:${C.goldLt};border-radius:0 999px 999px 0;font-size:0;line-height:0;">&nbsp;</td>
    </tr>
  </table>`
}

const sectionTitle = (text) =>
  `<p style="margin:22px 0 8px;font-family:${MONO};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">${esc(text)}</p>`

export function buildWinnerEmail(appUrl, group, winner, monthNum, member) {
  const total = group.members.length
  const pot = inr(group.amount * total)
  const link = memberLink(appUrl, group, member)
  const isYou = winner.id === member.id
  const past = winnersSoFar(group)
  const wonIds = new Set(past.map((w) => w.member.id))
  const remaining = group.members.filter((m) => !wonIds.has(m.id))
  const left = remaining.length
  const done = total - left
  const youWon = past.find((w) => w.member.id === member.id)
  const youWaiting = !youWon
  const nextDate = left ? fmtDate(drawDateFor(group, done)) : null

  const yourLine = isYou
    ? `The wheel picked you for Month ${monthNum}. Your admin will arrange the payout of ${pot}.`
    : youWon
      ? `You already won in Month ${youWon.month + 1}. Keep paying your share until the cycle ends.`
      : left
        ? `You're still in. ${left} member${left > 1 ? 's' : ''} left, so your chance next month is 1 in ${left}.`
        : ''

  // Timeline rows: every month drawn so far, this month highlighted
  const rows = past.map((w) => {
    const current = w.month === monthNum - 1
    const you = w.member.id === member.id
    const bg = current ? C.goldLt : 'transparent'
    return `
      <tr>
        <td style="padding:9px 10px;background:${bg};border-top:1px solid ${C.line};font-family:${MONO};font-size:12px;color:${C.muted};white-space:nowrap;">M${w.month + 1}</td>
        <td style="padding:9px 10px;background:${bg};border-top:1px solid ${C.line};font-family:${SANS};font-size:12px;color:${C.muted};white-space:nowrap;">${esc(fmtDate(drawDateFor(group, w.month)))}</td>
        <td style="padding:9px 10px;background:${bg};border-top:1px solid ${C.line};font-family:${SANS};font-size:14px;font-weight:${current ? 800 : 600};color:${C.ink};">${esc(w.member.name)}${you ? ` <span style="font-size:11px;font-weight:700;color:${C.teal};">(you)</span>` : ''}${current ? ` <span style="font-size:11px;font-weight:700;color:${C.goldDk};">· this month</span>` : ''}</td>
      </tr>`
  }).join('')

  const chips = remaining.map((m) => {
    const you = m.id === member.id
    return `<span style="display:inline-block;margin:0 6px 8px 0;padding:6px 12px;border-radius:999px;font-family:${SANS};font-size:13px;font-weight:600;${you ? `background:${C.teal};color:#ffffff;` : `background:${C.goldLt};color:${C.tealDeep};border:1px solid #bfe3e8;`}">${esc(m.name)}${you ? ' (you)' : ''}</span>`
  }).join('')

  const spotlight = `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 6px;">
    <tr><td style="border-radius:16px;background:${C.teal};background-image:${GRAD};padding:22px 22px 20px;">
      <p style="margin:0 0 6px;font-family:${MONO};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#d8f3f7;">Month ${monthNum} of ${total} · winner</p>
      <p style="margin:0 0 10px;font-family:${SANS};font-size:28px;line-height:1.15;font-weight:800;color:#ffffff;">${isYou ? 'You! 🎉' : `🏆 ${esc(winner.name)}`}</p>
      <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);font-family:${MONO};font-size:18px;font-weight:700;color:#ffffff;">${esc(pot)}</span>
    </td></tr>
  </table>`

  const progress = `
    ${sectionTitle('Where the circle stands')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td style="font-family:${SANS};font-size:14px;font-weight:700;color:${C.ink};">${done} of ${total} months done</td>
      <td align="right" style="font-family:${SANS};font-size:14px;font-weight:700;color:${left ? C.teal : C.goldDk};">${left ? `${left} left` : 'Cycle complete'}</td>
    </tr></table>
    ${progressBar(done, total)}
    ${nextDate ? `<p style="margin:2px 0 0;font-family:${SANS};font-size:12px;color:${C.muted};">Next draw: <b style="color:${C.ink};">${esc(nextDate)}</b></p>` : ''}`

  const timeline = `
    ${sectionTitle('Winners so far')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:12px;border-collapse:separate;overflow:hidden;">
      ${rows}
    </table>`

  const still = left ? `
    ${sectionTitle(`Still to win · ${left}`)}
    <div>${chips}</div>` : ''

  return {
    subject: isYou
      ? `🏆 You won Month ${monthNum} of ${group.name}!`
      : `🏆 ${winner.name} won Month ${monthNum} of ${group.name} · ${left} left`,
    text:
      `Hi ${member.name},\n\n` +
      `${isYou ? 'You' : winner.name} won the Month ${monthNum} draw of "${group.name}" (${pot}).\n` +
      (yourLine ? `${yourLine}\n` : '') + '\n' +
      `Progress: ${done} of ${total} months done${left ? `, ${left} left. Next draw: ${nextDate}` : '. Cycle complete'}.\n\n` +
      `Winners so far:\n` + past.map((w) => `  Month ${w.month + 1} (${fmtDate(drawDateFor(group, w.month))}): ${w.member.name}${w.member.id === member.id ? ' (you)' : ''}`).join('\n') + '\n\n' +
      (left ? `Still to win:\n  ${remaining.map((m) => m.name + (m.id === member.id ? ' (you)' : '')).join(', ')}\n\n` : '') +
      `Open your group:\n${link}\n\n` +
      `– BhishiPay`,
    html: layout({
      preheader: `${isYou ? 'You' : winner.name} won Month ${monthNum} · ${pot} · ${left ? `${left} left` : 'cycle complete'}`,
      body:
        kicker(`${group.name} · Month ${monthNum} draw`) +
        spotlight +
        (yourLine ? para(`Hi ${esc(member.name)}, ${esc(yourLine.charAt(0).toLowerCase() + yourLine.slice(1))}`) : '') +
        progress +
        timeline +
        still +
        `<div style="height:18px;"></div>` +
        button(link, youWaiting && left ? 'See the wheel' : 'See the ledger'),
    }),
  }
}

// Demo mode only: in production, Supabase Auth emails the login code itself
export function buildOtpEmail(code) {
  return {
    subject: `${code} is your BhishiPay login code`,
    text:
      `Your one-time BhishiPay login code is: ${code}\n\n` +
      `It expires in 10 minutes. If you didn't ask for it, ignore this email.\n\n` +
      `– BhishiPay`,
    html: layout({
      preheader: `Your login code is ${code}. It expires in 10 minutes.`,
      body:
        kicker('Login code') +
        heading('Here’s your code') +
        para('Enter it on BhishiPay to open your Bhishi.') +
        codeBox(code) +
        small('It expires in 10 minutes and works once. If you didn’t ask for it, you can ignore this email.'),
    }),
  }
}
