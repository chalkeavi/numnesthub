/**
 * src/lib/db.js
 *
 * Unified database interface.
 * ─ Uses localStorage  when VITE_SUPABASE_URL is NOT set  (demo mode, one browser)
 * ─ Uses Supabase      when VITE_SUPABASE_URL IS set       (production)
 *
 * Both implementations share the same async API.
 *
 * Member shape: { id, name, email, phone, isAdmin, token?, code? }
 *   email, phone – in Supabase mode only for the viewer's own row, or for every
 *                  row when the viewer is an admin (005_private_contacts.sql)
 *   token – secret in the member's personal link (/dashboard/<group>?m=<token>)
 *   code  – short personal Bhishi code typed on the login screen (e.g. K7MQ-3XPA)
 *   In Supabase mode the browser never receives other members' token or code;
 *   getViewer() returns the signed-in member with their own keys only.
 * group.winners:     { [monthIdx]: memberId }
 * group.withdrawals: { [monthIdx]: [memberId, ...] }  – sat out that month's wheel
 *
 * Security: in Supabase mode every check (who is a member, who is an admin, the
 * draw date, who may win) is enforced by the database functions in
 * supabase/migrations/001_initial.sql. Demo mode keeps everything in this browser,
 * so its checks are only for show.
 */
import { supabase } from './supabase.js'

// ───────────────────────────────────────────────────────
//  Helpers
// ───────────────────────────────────────────────────────
const rand    = (n) => crypto.getRandomValues(new Uint8Array(n))
const genId   = (prefix = 'id') => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
const genToken = () => Array.from(rand(16), (b) => b.toString(16).padStart(2, '0')).join('')
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const genCode = () => {
  const c = Array.from(rand(8), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('')
  return `${c.slice(0, 4)}-${c.slice(4)}`
}
export const normCode  = (s = '') => {
  const c = String(s).toUpperCase().replace(/[^A-Z0-9]/g, '')
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c
}
export const normEmail = (s = '') => String(s).trim().toLowerCase()

/**
 * Names go into emails, so keep them short and free of links and phone numbers.
 * Returns an error message, or '' when fine. Same rule as public.clean_label() in SQL.
 */
export function labelProblem(s, what) {
  const v = String(s || '').trim()
  if (!v || v.length > 60) return `${what} must be 1 to 60 characters`
  if (/(https?:|www\.|[a-z0-9-]+\.(com|net|org|in|io|co|ly|me|xyz|info|link|app|site)\b)/i.test(v) ||
      v.replace(/\D/g, '').length >= 9) return `${what} cannot contain links or phone numbers`
  return ''
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}
const OTP_TTL_MS = 10 * 60 * 1000

const cleanMember = (m) => ({
  name:    m.name.trim(),
  email:   normEmail(m.email),
  phone:   (m.phone || '').trim(),
  isAdmin: !!m.isAdmin,
})

const lsKey   = 'bhishi_groups_v4' // v4: email members with admin flag, link token and personal code
const persist = (data) => localStorage.setItem(lsKey, JSON.stringify(data))
const restore = ()     => JSON.parse(localStorage.getItem(lsKey) || '[]')
const otpKey  = 'bhishi_otps'

// ───────────────────────────────────────────────────────
//  LOCAL  (localStorage, demo only)
// ───────────────────────────────────────────────────────
const local = {
  async createGroup(data) {
    const all   = restore()
    const group = {
      id:           genId('grp'),
      name:         data.name,
      adminName:    data.members[0].name.trim(),
      amount:       Number(data.amount),
      drawDay:      Number(data.drawDay),
      startDate:    data.startDate,
      currentMonth: 0,
      winners:      {},
      withdrawals:  {},
      created:      new Date().toISOString(),
      // members[0] is the creator and is always an admin
      members: data.members.map((m, i) => ({
        id:    genId('mem'),
        ...cleanMember(m),
        isAdmin: i === 0 || !!m.isAdmin,
        token: genToken(),
        code:  genCode(),
      })),
    }
    all.push(group)
    persist(all)
    return group
  },

  async getGroup(id) {
    return restore().find((g) => g.id === id && !g.deletedAt) ?? null
  },

  async getAllGroups() {
    return restore().filter((g) => !g.deletedAt)
  },

  // Groups this email belongs to
  async getGroupsByEmail(email) {
    const e = normEmail(email)
    if (!e) return []
    return restore().filter((g) => !g.deletedAt && g.members.some((m) => m.email === e))
  },

  async findByCode(code) {
    const c = normCode(code)
    for (const g of restore().filter((x) => !x.deletedAt)) {
      const member = g.members.find((m) => m.code === c)
      if (member) return { group: g, member }
    }
    return null
  },

  // The member this browser is signed in as
  async getViewer(group) {
    const token = session.get(group.id)
    return group.members?.find((m) => m.token === token) || null
  },

  // What a locked-out visitor sees: the group name, and a first name for a personal link
  async groupPreview(id, token) {
    const g = restore().find((x) => x.id === id && !x.deletedAt)
    if (!g) return null
    const m = token ? g.members.find((x) => x.token === token) : null
    return { name: g.name, greetName: m ? m.name.split(' ')[0] : null }
  },

  async saveOtp(email, code) {
    const all = JSON.parse(localStorage.getItem(otpKey) || '{}')
    all[normEmail(email)] = { hash: await sha256(code), expires: Date.now() + OTP_TTL_MS }
    localStorage.setItem(otpKey, JSON.stringify(all))
  },

  async verifyOtp(email, code) {
    const all = JSON.parse(localStorage.getItem(otpKey) || '{}')
    const rec = all[normEmail(email)]
    if (!rec || rec.expires < Date.now() || rec.hash !== await sha256(String(code).trim())) return false
    delete all[normEmail(email)] // one-time
    localStorage.setItem(otpKey, JSON.stringify(all))
    return true
  },

  async addWithdrawal(groupId, monthIdx, memberId) {
    const all = restore()
    const g = all.find((x) => x.id === groupId)
    if (!g) return null
    g.withdrawals ??= {}
    const list = g.withdrawals[String(monthIdx)] ??= []
    if (!list.includes(memberId)) list.push(memberId)
    persist(all)
    return g
  },

  async recordWinner(groupId, monthIdx, memberId) {
    const all = restore()
    const idx = all.findIndex((g) => g.id === groupId)
    if (idx < 0) return null
    all[idx].winners[String(monthIdx)] = memberId
    all[idx].currentMonth = monthIdx + 1
    persist(all)
    return all[idx]
  },

  // Same rules as public.add_member / update_member (002_member_editing.sql)
  async addMember(groupId, data) {
    const all = restore()
    const g = all.find((x) => x.id === groupId)
    if (!g) throw new Error('Bhishi not found')
    if (Object.keys(g.winners || {}).length) throw new Error('This Bhishi has started, so no new members can join. You can still edit existing members.')
    const m = { id: genId('mem'), ...cleanMember(data), token: genToken(), code: genCode() }
    if (g.members.some((x) => x.email === m.email)) throw new Error(`${m.email} is already in this Bhishi`)
    g.members.push(m)
    persist(all)
    return { group: g, member: m }
  },

  async updateMember(groupId, memberId, data) {
    const all = restore()
    const g = all.find((x) => x.id === groupId)
    const i = g?.members.findIndex((x) => x.id === memberId) ?? -1
    if (i < 0) throw new Error('Member not found')
    const c = cleanMember(data)
    if (g.members.some((x) => x.email === c.email && x.id !== memberId)) throw new Error(`${c.email} is already in this Bhishi`)
    g.members[i] = { ...g.members[i], ...c, isAdmin: i === 0 || c.isAdmin }
    if (i === 0) g.adminName = c.name
    persist(all)
    return { group: g, member: g.members[i] }
  },

  // Same rules as public.update_my_profile (005_private_contacts.sql)
  async updateMyProfile(groupId, data) {
    const all = restore()
    const g = all.find((x) => x.id === groupId)
    const i = g?.members.findIndex((x) => x.token === session.get(groupId)) ?? -1
    if (i < 0) throw new Error('You are not in this Bhishi')
    const c = cleanMember(data)
    if (g.members.some((x, j) => x.email === c.email && j !== i)) throw new Error('That email is already used by another member of this Bhishi')
    g.members[i] = { ...g.members[i], name: c.name, email: c.email, phone: c.phone }
    if (i === 0) g.adminName = c.name
    persist(all)
    return { group: g, member: g.members[i] }
  },

  // Same rules as public.import_past_winners (004_past_winners.sql)
  async importPastWinners(groupId, memberIds) {
    const all = restore()
    const g = all.find((x) => x.id === groupId)
    if (!g) throw new Error('Bhishi not found')
    if (Object.keys(g.winners || {}).length) throw new Error('Earlier winners can only be added before the first draw on NumNestHub')
    if (new Set(memberIds).size !== memberIds.length) throw new Error('Each member can win only once')
    memberIds.forEach((id, i) => { g.winners[String(i)] = id })
    g.currentMonth = memberIds.length
    persist(all)
    return g
  },

  // Creator only (the first member); the app has already checked a fresh email code
  async deleteGroup(groupId) {
    const all = restore()
    const g = all.find((x) => x.id === groupId)
    if (g) { g.deletedAt = new Date().toISOString(); persist(all) }
  },

  async signOut() {},
}

// ───────────────────────────────────────────────────────
//  REMOTE  (Supabase)
// ───────────────────────────────────────────────────────
function mapRow(g, contacts = {}) {
  const winners = {}
  for (const d of g.draws ?? []) winners[String(d.month_index)] = d.member_id
  const withdrawals = {}
  for (const w of g.withdrawals ?? []) (withdrawals[String(w.month_index)] ??= []).push(w.member_id)
  return {
    id:           g.id,
    name:         g.name,
    adminName:    g.admin_name,
    amount:       g.amount,
    drawDay:      g.draw_day,
    startDate:    g.start_date,
    currentMonth: g.current_month ?? 0,
    created:      g.created_at,
    winners,
    withdrawals,
    members: (g.members ?? [])
      .sort((a, b) => a.position - b.position)
      .map((m) => ({ id: m.id, name: m.name, email: contacts[m.id]?.email || '', phone: contacts[m.id]?.phone || '', isAdmin: m.is_admin })),
  }
}

// Row Level Security returns only groups the signed-in user belongs to.
// Emails and phones are not readable here; member_contacts() gives the ones this user may see.
const selectQ = '*, members(id, name, is_admin, position), draws(month_index, member_id), withdrawals(month_index, member_id)'

async function loadContacts() {
  const { data, error } = await supabase.rpc('member_contacts')
  if (error) return {}
  return Object.fromEntries((data ?? []).map((c) => [c.member_id, c]))
}

// Turn a database refusal into a message for the user
const fail = (error) => { throw new Error(error?.message || 'Something went wrong') }

const remote = {
  async createGroup(data) {
    const { data: id, error } = await supabase.rpc('create_group', {
      p_name:       data.name,
      p_amount:     Number(data.amount),
      p_draw_day:   Number(data.drawDay),
      p_start_date: data.startDate,
      p_members:    data.members.map((m) => ({ name: m.name, email: m.email, phone: m.phone || '', isAdmin: !!m.isAdmin })),
    })
    if (error) fail(error)
    return this.getGroup(id)
  },

  async getGroup(id) {
    const [{ data, error }, contacts] = await Promise.all([
      supabase.from('groups').select(selectQ).eq('id', id).maybeSingle(),
      loadContacts(),
    ])
    if (error || !data) return null
    return mapRow(data, contacts)
  },

  async getAllGroups() {
    const [{ data, error }, contacts] = await Promise.all([
      supabase.from('groups').select(selectQ).order('created_at', { ascending: false }),
      loadContacts(),
    ])
    if (error) return []
    return (data ?? []).map((g) => mapRow(g, contacts))
  },

  // Groups of the signed-in user (the email was proven by the one-time code)
  async getGroupsByEmail() {
    return this.getAllGroups()
  },

  async findByCode(code) {
    const { data: s } = await supabase.auth.getSession()
    if (!s.session) {
      const { error } = await supabase.auth.signInAnonymously()
      if (error) fail(error)
    }
    const { data: groupId, error } = await supabase.rpc('redeem_code', { p_code: normCode(code) })
    if (error) fail(error)
    if (!groupId) return null
    const group = await this.getGroup(groupId)
    const member = group && await this.getViewer(group)
    return member ? { group, member } : null
  },

  async getViewer(group) {
    const { data } = await supabase.rpc('my_member', { p_group: group.id })
    const me = data?.[0]
    const m = me && group.members?.find((x) => x.id === me.member_id)
    return m ? { ...m, token: me.token, code: me.code } : null
  },

  async groupPreview(id, token) {
    const { data } = await supabase.rpc('group_preview', { p_group: id, p_token: token || null })
    const p = data?.[0]
    return p ? { name: p.name, greetName: p.greet_name } : null
  },

  async addWithdrawal(groupId, _monthIdx, memberId) {
    const { error } = await supabase.rpc('withdraw_member', { p_group: groupId, p_member: memberId })
    if (error) fail(error)
    return this.getGroup(groupId)
  },

  async recordWinner(groupId, _monthIdx, memberId) {
    const { error } = await supabase.rpc('record_draw', { p_group: groupId, p_member: memberId })
    if (error) fail(error)
    return this.getGroup(groupId)
  },

  // Admin only, before the first winner (checked by the database)
  async addMember(groupId, data) {
    const { data: id, error } = await supabase.rpc('add_member', {
      p_group: groupId, p_name: data.name, p_email: data.email, p_phone: data.phone || '', p_is_admin: !!data.isAdmin,
    })
    if (error) fail(error)
    const group = await this.getGroup(groupId)
    return { group, member: group.members.find((m) => m.id === id) }
  },

  // Admin only, before any draw here; months whose draw date has passed (checked by the database)
  async importPastWinners(groupId, memberIds) {
    const { error } = await supabase.rpc('import_past_winners', { p_group: groupId, p_members: memberIds })
    if (error) fail(error)
    return this.getGroup(groupId)
  },

  // Admin only, any time (checked by the database)
  async updateMember(groupId, memberId, data) {
    const { error } = await supabase.rpc('update_member', {
      p_group: groupId, p_member: memberId, p_name: data.name, p_email: data.email, p_phone: data.phone || '', p_is_admin: !!data.isAdmin,
    })
    if (error) fail(error)
    const group = await this.getGroup(groupId)
    return { group, member: group.members.find((m) => m.id === memberId) }
  },

  // Any member, their own row only (checked by the database)
  async updateMyProfile(groupId, data) {
    const { error } = await supabase.rpc('update_my_profile', {
      p_group: groupId, p_name: data.name, p_email: data.email, p_phone: data.phone || '',
    })
    if (error) fail(error)
    const group = await this.getGroup(groupId)
    return { group, member: group && await this.getViewer(group) }
  },

  // Creator only, within 10 minutes of a fresh email code (checked by the database)
  async deleteGroup(groupId) {
    const { error } = await supabase.rpc('delete_my_group', { p_group: groupId })
    if (error) fail(error)
  },

  async signOut() {
    await supabase.auth.signOut()
  },
}

// ───────────────────────────────────────────────────────
//  Export: auto-select backend
// ───────────────────────────────────────────────────────
export const db = supabase ? remote : local

// ───────────────────────────────────────────────────────
//  Device bookkeeping: which Bhishis this browser has opened
//  ({ [groupId]: memberToken } in localStorage). In demo mode this is also the
//  sign-in; with Supabase the sign-in is the Supabase Auth session.
// ───────────────────────────────────────────────────────
const sessKey = 'bhishi_sessions'
const changed = () => window.dispatchEvent(new Event('bhishi-session'))
export const session = {
  all:  () => JSON.parse(localStorage.getItem(sessKey) || '{}'),
  get:  (groupId) => session.all()[groupId] || null,
  set:  (groupId, token) => {
    localStorage.setItem(sessKey, JSON.stringify({ ...session.all(), [groupId]: token }))
    changed()
  },
  // Forget one Bhishi on this device (after it was deleted)
  remove: (groupId) => {
    const all = session.all(); delete all[groupId]
    localStorage.setItem(sessKey, JSON.stringify(all))
    changed()
  },
  // Log out: forget every Bhishi this device was signed in to
  clear: () => { localStorage.removeItem(sessKey); db.signOut().catch(() => {}); changed() },
  // Most recently opened group, for the "My Bhishi" link
  lastGroupId: () => Object.keys(session.all()).pop() || null,
  // Re-adding a key moves it to the end, so lastGroupId tracks the latest visit
  touch: (groupId) => {
    const all = session.all()
    if (!all[groupId]) return
    const token = all[groupId]; delete all[groupId]
    localStorage.setItem(sessKey, JSON.stringify({ ...all, [groupId]: token }))
  },
  // Sign this device in as `email` in each of the given groups
  setForEmail: (groups, email) => {
    const e = normEmail(email)
    for (const g of groups) {
      const m = g.members.find((x) => x.email === e)
      if (m) session.set(g.id, m.token || m.id)
    }
  },
}

export const isGroupActive = (g) => (g.currentMonth || 0) < g.members.length
