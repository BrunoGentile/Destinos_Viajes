import { getConfig } from './config.js';

export async function sb(path, { method = 'GET', body, prefer } = {}) {
  const cfg = getConfig(['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);
  const url = `${cfg.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${path}`;

  const headers = {
    apikey: cfg.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${cfg.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json'
  };
  if (prefer) headers.Prefer = prefer;

  const resp = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const text = await resp.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!resp.ok) {
    const detalle = typeof data === 'string' ? data : JSON.stringify(data);
    const error = new Error(`Supabase ${resp.status}: ${detalle}`);
    error.status = resp.status;
    error.data = data;
    throw error;
  }
  return data;
}

export async function rpc(nombre, args) {
  return sb(`rpc/${nombre}`, { method: 'POST', body: args });
}
