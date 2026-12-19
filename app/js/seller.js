import { requireRole, signOut, escapeHtml } from '../../js/auth.js';
import { getSupabase } from '../../js/supabase-browser.js';

const msg = document.getElementById('msg');
const gate = await requireRole(['seller', 'admin']);

if (!gate.ok) {
  window.location.href = gate.reason === 'no_session' ? '/app/login.html' : '/app/index.html';
} else {
  const { profile } = gate;
  document.getElementById('who').textContent = `${profile.email || ''} · ${profile.role}`;
  const supabase = getSupabase();
  const [promos, agencies] = await Promise.all([
    supabase.from('promotions').select('id,destination,name,price,currency,departure_date,source_url,agency_id').eq('status', 'active').order('last_verified_at', { ascending: false }).limit(100),
    supabase.from('agencies').select('id,name').eq('active', true)
  ]);
  if (promos.error) msg.innerHTML = `<div class="app-error">Error: ${escapeHtml(promos.error.message)}</div>`;
  const agMap = new Map((agencies.data || []).map(a => [a.id, a.name]));
  const rows = promos.data || [];
  document.getElementById('kpiPromos').textContent = rows.length;
  document.getElementById('kpiAgencies').textContent = (agencies.data || []).length;
  document.getElementById('rows').innerHTML = rows.length ? rows.map(p => `
    <tr>
      <td>${escapeHtml(p.destination || p.name || '')}</td>
      <td>${escapeHtml(agMap.get(p.agency_id) || p.agency_id || '')}</td>
      <td>${p.price == null ? 'Consultar' : `${escapeHtml(p.currency || 'ARS')} ${p.price}`}</td>
      <td>${escapeHtml(p.departure_date || '-')}</td>
      <td>${p.source_url ? `<a href="${escapeHtml(p.source_url)}" target="_blank" rel="noopener noreferrer">Ver</a>` : '-'}</td>
    </tr>
  `).join('') : '<tr><td colspan="5">No hay promociones activas.</td></tr>';
}

document.getElementById('logout').addEventListener('click', async () => {
  await signOut();
  window.location.href = '/app/login.html';
});
