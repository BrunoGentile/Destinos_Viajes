import { DATA_CONFIG } from './config.js';

function normalizarRespuestaScript(payload) {
  if (!payload || typeof payload !== 'object') return { promotions: [], agencies: [] };

  const promotions = Array.isArray(payload.promotions)
    ? payload.promotions
    : Array.isArray(payload.data) && payload.data.length && typeof payload.data[0] === 'object' && ('agency_id' in payload.data[0] || 'destination' in payload.data[0])
      ? payload.data
      : [];

  const agencies = Array.isArray(payload.agencies) ? payload.agencies : [];
  return { promotions, agencies };
}

async function cargarDesdeSupabase() {
  const url = String(DATA_CONFIG.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = String(DATA_CONFIG.SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) throw new Error('Supabase no configurado');

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`
  };

  const [promResp, agResp] = await Promise.all([
    fetch(`${url}/rest/v1/promotions?select=*&status=eq.active&order=last_verified_at.desc.nullslast,departure_date.asc.nullslast`, { headers }),
    fetch(`${url}/rest/v1/agencies?select=*&active=eq.true&order=name.asc`, { headers })
  ]);

  if (!promResp.ok) throw new Error(`Supabase promotions respondió ${promResp.status}`);
  if (!agResp.ok) throw new Error(`Supabase agencies respondió ${agResp.status}`);

  const promotions = await promResp.json();
  const agencies = await agResp.json();
  if (!Array.isArray(promotions) || !Array.isArray(agencies)) {
    throw new Error('Respuesta Supabase inválida');
  }

  return { promotions, agencies, source: 'supabase' };
}

async function cargarDesdeScript() {
  const base = String(DATA_CONFIG.SCRIPT_URL || '').trim();
  if (!base || !base.includes('/exec')) {
    throw new Error('SCRIPT_URL no configurada');
  }

  const separador = base.includes('?') ? '&' : '?';
  const url = `${base}${separador}action=catalog&t=${Date.now()}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Script respondió ${resp.status}`);

  const payload = await resp.json();
  if (payload && payload.status === 'error') {
    throw new Error(payload.mensaje || 'Error del script');
  }

  const { promotions, agencies } = normalizarRespuestaScript(payload);
  if (!promotions.length && !agencies.length) {
    throw new Error('El script no devolvió promociones/agencias');
  }

  return { promotions, agencies, source: 'script' };
}

async function cargarDesdeLocales() {
  const [respProm, respAg] = await Promise.all([
    fetch(`${DATA_CONFIG.PROMOTIONS_PATH}?t=${Date.now()}`),
    fetch(`${DATA_CONFIG.AGENCIES_PATH}?t=${Date.now()}`)
  ]);

  if (!respProm.ok) throw new Error(`No se pudo cargar ${DATA_CONFIG.PROMOTIONS_PATH} (${respProm.status})`);
  if (!respAg.ok) throw new Error(`No se pudo cargar ${DATA_CONFIG.AGENCIES_PATH} (${respAg.status})`);

  return {
    promotions: await respProm.json(),
    agencies: await respAg.json(),
    source: 'local'
  };
}

export async function cargarCatalogo() {
  const supabaseUrl = String(DATA_CONFIG.SUPABASE_URL || '').trim();
  const supabaseKey = String(DATA_CONFIG.SUPABASE_ANON_KEY || '').trim();
  if (supabaseUrl && supabaseKey) {
    try {
      return await cargarDesdeSupabase();
    } catch (error) {
      console.warn('No se pudo cargar desde Supabase, usando siguiente fuente:', error);
    }
  }

  if (String(DATA_CONFIG.SCRIPT_URL || '').trim().includes('/exec')) {
    try {
      return await cargarDesdeScript();
    } catch (error) {
      console.warn('No se pudo cargar desde Google Apps Script, usando respaldo local:', error);
    }
  }

  return cargarDesdeLocales();
}
