/**
 * src/lib/otp.js
 * Email one-time-code login, shared by the login dialog, the link gate and group creation.
 *
 * Supabase mode: Supabase Auth creates, emails, rate-limits and checks the code.
 * Demo mode: the code is made in this browser and shown on screen. That is only
 * safe because demo data never leaves this browser either.
 */
import { db, normEmail } from './db.js'
import { supabase } from './supabase.js'
import { saveOtpToOutbox } from './email.js'

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim())
const genOtp = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')

// Same answer whether or not the email is in a Bhishi, so nobody can test addresses
export const codeSentMessage = (email) => `If ${email} is in a Bhishi, a login code is on its way.`

/**
 * Ask for a code for `email`. `anyEmail` is for group creators, who are not in a Bhishi yet.
 * Returns { testCode } – the code itself in demo mode, otherwise null.
 */
export async function requestOtp(email, { anyEmail = false } = {}) {
  if (!isEmail(email)) throw new Error('Enter a valid email address')
  const e = normEmail(email)
  localStorage.setItem('bhishi_last_email', e)

  // Members: the server sends a code only if this email is in a Bhishi (same reply either way)
  if (supabase && !anyEmail) {
    const res = await fetch('/api/login-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: e }),
    }).catch(() => null)
    if (!res?.ok) throw new Error('Could not send the code. Try again.')
    return { testCode: null }
  }

  // Group creators prove their email directly with Supabase
  if (supabase) {
    const { error } = await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true } })
    if (error) throw new Error(error.status === 429 ? 'Too many codes asked for. Wait a minute and try again.' : 'Could not send the code. Try again.')
    return { testCode: null }
  }

  if (!anyEmail && !(await db.getGroupsByEmail(e)).length) return { testCode: null }
  const code = genOtp()
  await db.saveOtp(e, code)
  saveOtpToOutbox(e, code)
  return { testCode: code }
}

export async function verifyOtp(email, code) {
  if (supabase) {
    const { error } = await supabase.auth.verifyOtp({ email: normEmail(email), token: String(code).trim(), type: 'email' })
    return !error
  }
  return db.verifyOtp(email, code)
}

// The verified email of the current Supabase session, or null (demo mode: always null)
export async function signedInEmail() {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data.user && !data.user.is_anonymous ? normEmail(data.user.email) : null
}
