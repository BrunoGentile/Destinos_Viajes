import { requireRole, signOut, escapeHtml } from '../../js/auth.js';
import { getSupabase } from '../../js/supabase-browser.js';

const msg = document.getElementById('msg');
const gate = await requireRole(['agency', 'admin']);

if (!gate.ok) {
  window.location.href = gate.reason === 'no_session' ? '/app/login.html' : '/app/index.html';
} else {
  const { profile } = gate;
  document.getElementById('who').textContent = `${profile.email || ''} · agencia: ${profile.agency_id || 'sin asignar'}`;
  const supabase = getSupabase();
  let query = supabase
    .from('promotions')
    .select('id,name,destination,price,currency,status,last_verified_at')
    .order('last_verified_at', { ascending: false })
    .limit(200);
  if (profile.role === 'agency' && profile.agency_id) query = query.eq('agency_id', profile.agency_id);

  const { data, error } = await query;
  if (error) msg.innerHTML = `<div class="app-error">Error: ${escapeHtml(error.message)}</div>`;
  const rows = data || [];
  document.getElementById('rows').innerHTML = rows.length ? rows.map(p => `
    <tr>
      <td>${escapeHtml(p.destination || '')}</td>
      <td>${escapeHtml(p.name || '')}</td>
      <td>${p.price == null ? 'Consultar' : `${escapeHtml(p.currency || 'ARS')} ${p.price}`}</td>
      <td>${escapeHtml(p.status || '')}</td>
      <td>${escapeHtml((p.last_verified_at || '').slice(0, 10))}</td>
    </tr>
  `).join('') : '<tr><td colspan="5">No hay promociones para esta agencia.</td></tr>';
}

document.getElementById('logout').addEventListener('click', async () => {
  await signOut();
  window.location.href = '/app/login.html';
});
