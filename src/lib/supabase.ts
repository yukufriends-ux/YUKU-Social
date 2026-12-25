import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The URL and publishable key are public client configuration (never use service_role here).
// Environment values may override these defaults for isolated deployments.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || 'https://txvqakqcusvgwftnrxkd.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || 'sb_publishable_TJKn_s_rfAmY7bS6HU1TXQ_rUajtqjX';

/**
 * Public browser client only. Never place a service-role key in VITE_* variables.
 * RLS must be enabled and tested for every table before this client is used
 * for production data.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        headers: { 'X-Client-Info': 'yuku-social-web' },
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.',
    );
  }
  return supabase;
}
