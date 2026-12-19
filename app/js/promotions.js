import { requireRole, signOut, escapeHtml } from '../../js/auth.js';
import { getSupabase } from '../../js/supabase-browser.js';
import { formatearPrecio } from '../../js/utils.js';

const msg = document.getElementById('msg');
const rows = document.getElementById('rows');
const contador = document.getElementById('contador');
const filtroEstado = document.getElementById('filtroEstado');

function aviso(texto, tipo = 'notice') {
  msg.innerHTML = `<div class="app-${tipo === 'error' ? 'error' : tipo === 'ok' ? 'ok' : 'notice'}">${escapeHtml(texto)}</div>`;
}

const gate = await requireRole(['agency', 'admin']);
if (!gate.ok) {
  window.location.href = gate.reason === 'no_session' ? '/app/login.html' : '/app/index.html';
} else {
  const profile = gate.profile;
  const supabase = getSupabase();

  document.getElementById('who').textContent = `${profile.email || ''} · ${profile.role}`;
  document.getElementById('navAdmin').style.display = profile.role === 'admin' ? '' : 'none';
  document.getElementById('navAgency').style.display = profile.role === 'agency' ? '' : 'none';

  if (profile.role === 'agency' && !profile.agency_id) {
    aviso('Tu perfil no tiene una agencia asignada. Pedile a un admin que te asigne agency_id.', 'error');
    document.getElementById('btnNueva').style.display = 'none';
  }

  let agencias = new Map();
  const respAg = await supabase.from('agencies').select('id,name').eq('active', true).order('name');
  if (!respAg.error) agencias = new Map((respAg.data || []).map(a => [a.id, a.name]));

  async function cargar() {
    let query = supabase
      .from('promotions')
      .select('id,agency_id,name,destination,price,currency,price_basis,status,cupo_total,cupo_reservado,cupo_bloqueado,cupo_disponible,last_verified_at,updated_at')
      .order('updated_at', { ascending: false })
      .limit(300);

    if (profile.role === 'agency') {
      if (!profile.agency_id) return;
      query = query.eq('agency_id', profile.agency_id);
    }

    const { data, error } = await query;
    if (error) {
      aviso(`Error cargando promociones: ${error.message}`, 'error');
      rows.innerHTML = `<tr><td colspan="8">Error: ${escapeHtml(error.message)}</td></tr>`;
      return;
    }

    const estado = filtroEstado.value;
    const lista = estado ? (data || []).filter(p => p.status === estado) : (data || []);
    contador.textContent = `${lista.length} promoción${lista.length === 1 ? '' : 'es'}`;

    if (!lista.length) {
      rows.innerHTML = '<tr><td colspan="8">Sin promociones para este filtro.</td></tr>';
      return;
    }

    rows.innerHTML = lista.map(p => {
      const disp = p.cupo_disponible === null || p.cupo_disponible === undefined
        ? '<span class="app-muted">Consultar</span>'
        : Number(p.cupo_disponible) > 0
          ? `<strong>${escapeHtml(p.cupo_disponible)}</strong>`
          : '<span style="color:#991b1b;">Sin cupos</span>';
      const badge = `app-badge ${escapeHtml(p.status || '')}`;
      return `
        <tr>
          <td>
            <strong>${escapeHtml(p.name || p.id)}</strong>
            <div class="small app-muted">${escapeHtml(p.destination || '')} · ${escapeHtml(p.id)}</div>
          </td>
          <td>${escapeHtml(agencias.get(p.agency_id) || p.agency_id || '-')}</td>
          <td>${escapeHtml(formatearPrecio(p.price, p.currency, p.price_basis))}</td>
          <td><input class="app-cupo-input" type="number" min="0" data-cupo-total="${escapeHtml(p.id)}" value="${p.cupo_total ?? ''}"></td>
          <td><input class="app-cupo-input" type="number" min="0" data-cupo-reservado="${escapeHtml(p.id)}" value="${p.cupo_reservado ?? 0}"></td>
          <td>${disp}</td>
          <td><span class="${badge}">${escapeHtml(p.status || '')}</span></td>
          <td>
            <div class="app-actions-inline">
              <a class="app-btn tiny light" href="promocion-form.html?id=${encodeURIComponent(p.id)}">Editar</a>
              <button class="app-btn tiny" type="button" data-guardar-cupo="${escapeHtml(p.id)}">Cupo</button>
              ${p.status !== 'archived' ? `<button class="app-btn tiny light" type="button" data-estado="${escapeHtml(p.id)}" data-valor="${p.status === 'active' ? 'paused' : 'active'}">${p.status === 'active' ? 'Pausar' : 'Activar'}</button>` : ''}
              <button class="app-btn tiny danger" type="button" data-borrar="${escapeHtml(p.id)}">Borrar</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    rows.querySelectorAll('[data-guardar-cupo]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.guardarCupo;
        const totalRaw = rows.querySelector(`[data-cupo-total="${CSS.escape(id)}"]`)?.value;
        const reservadoRaw = rows.querySelector(`[data-cupo-reservado="${CSS.escape(id)}"]`)?.value;
        const total = totalRaw === '' ? null : Number(totalRaw);
        const reservado = reservadoRaw === '' ? 0 : Number(reservadoRaw);

        const { error } = await supabase
          .from('promotions')
          .update({ cupo_total: total, cupo_reservado: reservado, last_verified_at: new Date().toISOString() })
          .eq('id', id);

        if (error) aviso(`No se pudo guardar el cupo: ${error.message}`, 'error');
        else {
          aviso('Cupo actualizado.', 'ok');
          await cargar();
        }
      });
    });

    rows.querySelectorAll('[data-estado]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.estado;
        const { error } = await supabase
          .from('promotions')
          .update({ status: btn.dataset.valor, last_verified_at: new Date().toISOString() })
          .eq('id', id);
        if (error) aviso(`No se pudo cambiar el estado: ${error.message}`, 'error');
        else {
          aviso('Estado actualizado.', 'ok');
          await cargar();
        }
      });
    });

    rows.querySelectorAll('[data-borrar]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.borrar;
        if (!window.confirm(`¿Borrar la promoción ${id}? Esta acción no se puede deshacer.`)) return;
        const { error } = await supabase.from('promotions').delete().eq('id', id);
        if (error) aviso(`No se pudo borrar: ${error.message}`, 'error');
        else {
          aviso('Promoción borrada.', 'ok');
          await cargar();
        }
      });
    });
  }

  filtroEstado.addEventListener('change', cargar);
  await cargar();
}

document.getElementById('logout').addEventListener('click', async () => {
  await signOut();
  window.location.href = '/app/login.html';
});
