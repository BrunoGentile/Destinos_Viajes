import { requireRole, signOut, escapeHtml } from '../../js/auth.js';
import { getSupabase } from '../../js/supabase-browser.js';

const msg = document.getElementById('msg');
const gate = await requireRole(['admin']);

if (!gate.ok) {
  window.location.href = gate.reason === 'no_session' ? '/app/login.html' : '/app/index.html';
} else {
  const { profile } = gate;
  document.getElementById('who').textContent = `${profile.email || ''} · ${profile.role}`;
  const supabase = getSupabase();

  const [profiles, agencies, promos] = await Promise.all([
    supabase.from('profiles').select('email,full_name,role,agency_id,active').order('created_at', { ascending: false }).limit(100),
    supabase.from('agencies').select('id', { count: 'exact', head: true }).eq('active', true),
    supabase.from('promotions').select('id', { count: 'exact', head: true }).eq('status', 'active')
  ]);

  if (profiles.error) {
    msg.innerHTML = `<div class="app-error">Error cargando perfiles: ${escapeHtml(profiles.error.message)}</div>`;
  }
  document.getElementById('kpiUsers').textContent = profiles.data?.length ?? '0';
  document.getElementById('kpiAgencies').textContent = agencies.count ?? '0';
  document.getElementById('kpiPromos').textContent = promos.count ?? '0';

  const body = document.getElementById('usersBody');
  const rows = profiles.data || [];
  body.innerHTML = rows.length ? rows.map(p => `
    <tr>
      <td>${escapeHtml(p.email || '')}</td>
      <td>${escapeHtml(p.full_name || '')}</td>
      <td>${escapeHtml(p.role || '')}</td>
      <td>${escapeHtml(p.agency_id || '-')}</td>
      <td>${p.active ? 'Sí' : 'No'}</td>
    </tr>
  `).join('') : '<tr><td colspan="5">Sin usuarios.</td></tr>';
}

document.getElementById('logout').addEventListener('click', async () => {
  await signOut();
  window.location.href = '/app/login.html';
});
