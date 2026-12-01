/**
 * src/lib/supabase.js
 *
 * Exports a Supabase client when env vars are present, null otherwise.
 * The app automatically uses localStorage mode when supabase is null.
 */
import { createClient } from '@supabase/supabase-js'

const url  = import.meta.env.VITE_SUPABASE_URL
const key  = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && key ? createClient(url, key) : null
export const isSupabaseEnabled = !!supabase

