import { getSupabase, isSupabaseConfigured } from './supabase-browser.js';

export async function getSession() {
  const supabase = getSupabase();
  if (!supabase) return { supabase: null, session: null, user: null };
  const { data, error } = await supabase.auth.getSession();
  if (error) console.warn('getSession error', error);
  return { supabase, session: data?.session || null, user: data?.session?.user || null };
}

export async function getMyProfile() {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { supabase, user: null, profile: null };

  const { data, error } = await supabase
    .from('profiles')
    .select('id,email,full_name,role,agency_id,active')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.warn('getMyProfile error', error);
    return { supabase, user, profile: null, error };
  }
  return { supabase, user, profile: data || null };
}

export async function signInWithGoogle() {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase no está configurado (SUPABASE_URL / SUPABASE_ANON_KEY).');
  const redirectTo = new URL('/app/index.html', window.location.origin).toString();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo }
  });
  if (error) throw error;
}

export async function signOut() {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export function roleHome(role) {
  if (role === 'admin') return '/app/admin.html';
  if (role === 'agency') return '/app/agency.html';
  if (role === 'seller') return '/app/seller.html';
  return '/app/login.html';
}

export async function requireRole(allowedRoles = []) {
  if (!isSupabaseConfigured()) {
    return { ok: false, reason: 'not_configured' };
  }
  const { user, profile, error } = await getMyProfile();
  if (!user) return { ok: false, reason: 'no_session' };
  if (error) return { ok: false, reason: 'profile_error', error };
  if (!profile) return { ok: false, reason: 'no_profile', user };
  if (!profile.active) return { ok: false, reason: 'inactive', user, profile };
  if (allowedRoles.length && !allowedRoles.includes(profile.role)) {
    return { ok: false, reason: 'forbidden', user, profile };
  }
  return { ok: true, user, profile };
}

export function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}
