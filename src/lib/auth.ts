import { requireSupabase } from './supabase';

/** Real Supabase Auth helpers. The legacy demo AuthScreen is not wired to these yet. */
export async function signInWithPassword(email: string, password: string) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUpWithPassword(
  email: string,
  password: string,
  metadata: { full_name: string; phone?: string; city?: string; is_adult_confirmed: boolean; policy_version: string },
) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}
