import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { DATA_CONFIG } from './config.js';

let client = null;

export function getSupabase() {
  if (client) return client;
  const url = String(DATA_CONFIG.SUPABASE_URL || '').trim();
  const key = String(DATA_CONFIG.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return null;
  client = createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  return client;
}

export function isSupabaseConfigured() {
  return !!(String(DATA_CONFIG.SUPABASE_URL || '').trim() && String(DATA_CONFIG.SUPABASE_ANON_KEY || '').trim());
}
