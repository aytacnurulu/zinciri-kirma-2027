// Template for supabaseConfig.js — copy this file over supabaseConfig.js and fill in your values.
//
// !! WARNING !!
// Only the `anon` (public) key belongs in frontend code. It is safe because every table is
// protected by Row Level Security. NEVER paste the `service_role` key (or any secret/JWT secret)
// here: it bypasses RLS and would give every visitor full access to all users' data.
export const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR-SUPABASE-ANON-KEY';
