/**
 * functions/api/login-code.js – Cloudflare Pages Function (POST /api/login-code)
 *
 * Emails a Bhishi login code, but only to addresses that belong to a Bhishi
 * (one that has not been deleted).
 * The reply is always the same ({ ok: true }), so nobody can use this to test
 * who is a member. Supabase Auth creates, emails, rate-limits and checks the code.
 *
 *   POST { email }
 *
 * Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see send-email.js).
 * Group creators are not members yet, so the create screen asks Supabase directly.
 */
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

function sameOrigin(request) {
  const origin = request.headers.get('Origin')
  if (!origin) return false
  try { return new URL(origin).host === new URL(request.url).host } catch { return false }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function onRequestPost({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'Login is not configured on the server' }, 501)
  if (!sameOrigin(request)) return json({ error: 'Forbidden' }, 403)

  let body
  try { body = await request.json() } catch { return json({ error: 'Invalid request' }, 400) }
  const email = String(body?.email || '').trim().toLowerCase()
  if (!EMAIL.test(email) || email.length > 254) return json({ error: 'Enter a valid email address' }, 400)

  const base = env.SUPABASE_URL.replace(/\/$/, '')
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  const headers = { apikey: key, 'Content-Type': 'application/json' }
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}` // legacy JWT-style service key

  try {
    const res = await fetch(`${base}/rest/v1/members?email=eq.${encodeURIComponent(email)}&select=id,groups!inner(id)&groups.deleted_at=is.null&limit=1`, { headers })
    const rows = res.ok ? await res.json() : []
    if (rows.length) {
      const otp = await fetch(`${base}/auth/v1/otp`, { method: 'POST', headers, body: JSON.stringify({ email, create_user: true }) })
      if (!otp.ok) console.error('login-code: Supabase OTP', otp.status)
    }
  } catch (err) {
    console.error('login-code', err.message)
  }
  return json({ ok: true })
}
