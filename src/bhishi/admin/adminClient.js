/**
 * src/admin/adminClient.js
 *
 * A Supabase client just for the site-owner page. It keeps its login in
 * sessionStorage under its own key, so:
 *  * it never reuses (or signs out) a Bhishi member login in the same browser,
 *  * closing the tab ends the admin login.
 * Every check (admin list, secret key, unlock expiry) happens in the database;
 * this page only shows what the server returns.
 */
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const adminDb = url && key
  ? createClient(url, key, {
      auth: { storageKey: 'nnh-site-admin', storage: window.sessionStorage, persistSession: true, autoRefreshToken: true },
    })
  : null

export async function sendAdminCode(email) {
  const res = await fetch('/api/admin-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }).catch(() => null)
  if (!res?.ok) throw new Error('Could not send the code. Try again in a minute.')
}

export async function verifyAdminCode(email, code) {
  const { error } = await adminDb.auth.verifyOtp({ email, token: String(code).trim(), type: 'email' })
  return !error
}

// { admin, has_key, unlocked, expires_at }
export async function adminStatus() {
  const { data, error } = await adminDb.rpc('site_admin_status')
  if (error) throw new Error('Could not check access')
  return data || {}
}

export async function unlock(secret) {
  const { data, error } = await adminDb.rpc('site_admin_unlock', { p_key: secret })
  if (error) throw new Error(error.code === '54000' ? error.message : 'Could not check the key')
  return data === true
}

export async function loadBhishis() {
  const { data, error } = await adminDb.rpc('site_admin_bhishis')
  if (error) throw Object.assign(new Error('Your admin session has ended'), { locked: error.code === '42501' })
  return data || []
}

export async function signOut() {
  await adminDb.rpc('site_admin_lock').catch(() => {})
  await adminDb.auth.signOut().catch(() => {})
}

// Soft delete / restore / delete for good. Each one is checked in the database.
async function act(fn, group) {
  const { error } = await adminDb.rpc(fn, { p_group: group })
  if (error) throw Object.assign(new Error(error.code === '42501' ? 'Your admin session has ended' : 'That did not work. Try again.'), { locked: error.code === '42501' })
}
export const deleteBhishi  = (id) => act('site_admin_delete', id)
export const restoreBhishi = (id) => act('site_admin_restore', id)
export const purgeBhishi   = (id) => act('site_admin_purge', id)
