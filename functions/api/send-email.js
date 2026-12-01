/**
 * functions/api/send-email.js – Cloudflare Pages Function (POST /api/send-email)
 *
 * Sends one plain-text email through Brevo's free tier. The API key stays here
 * on the server, never in the browser.
 *
 * Set in Cloudflare Pages → Settings → Variables and Secrets:
 *   BREVO_API_KEY  (secret)  – from Brevo → SMTP & API → API Keys
 *   SENDER_EMAIL             – a sender you verified in Brevo
 *   SENDER_NAME              – e.g. BhishiPay
 *
 * Prototype limits: only same-site requests, one recipient, short messages.
 * Anyone on the site can still trigger emails; tie this to Supabase members
 * before going live.
 */
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export async function onRequestPost({ request, env }) {
  if (!env.BREVO_API_KEY || !env.SENDER_EMAIL) return json({ error: 'Email is not configured on the server' }, 501)

  const origin = request.headers.get('Origin')
  if (!origin || new URL(origin).host !== new URL(request.url).host) return json({ error: 'Forbidden' }, 403)

  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid JSON' }, 400) }
  const { to, name, subject, text, html } = body || {}
  if (typeof to !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({ error: 'Invalid recipient' }, 400)
  if (typeof subject !== 'string' || typeof text !== 'string' || subject.length > 200 || text.length > 5000) {
    return json({ error: 'Invalid message' }, 400)
  }
  if (html !== undefined && (typeof html !== 'string' || html.length > 40000)) return json({ error: 'Invalid message' }, 400)

  let res
  try {
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: env.SENDER_EMAIL, name: env.SENDER_NAME || 'BhishiPay' },
        // Brevo rejects an empty name, so only send one when we have it
        to: [typeof name === 'string' && name.trim() ? { email: to, name: name.trim().slice(0, 100) } : { email: to }],
        subject,
        textContent: text,
      ...(html ? { htmlContent: html } : {}),
      }),
    })
  } catch (err) {
    return json({ error: err?.message || 'Network error reaching Brevo' }, 502)
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    return json({ error: err.message || 'Brevo rejected the email' }, 502)
  }
  return json({ ok: true })
}
