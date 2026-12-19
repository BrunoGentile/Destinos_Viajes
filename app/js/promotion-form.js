import { requireRole, signOut, escapeHtml } from '../../js/auth.js';
import { getSupabase } from '../../js/supabase-browser.js';

const msg = document.getElementById('msg');
const form = document.getElementById('formPromo');
const idInput = document.getElementById('id');
const agencySelect = document.getElementById('agency_id');
const btnGuardar = document.getElementById('btnGuardar');
const params = new URLSearchParams(window.location.search);
const editId = params.get('id');

function aviso(texto, tipo = 'notice') {
  msg.innerHTML = `<div class="app-${tipo === 'error' ? 'error' : tipo === 'ok' ? 'ok' : 'notice'}">${escapeHtml(texto)}</div>`;
}

function valor(id) {
  return document.getElementById(id).value.trim();
}

function numero(id, vacio = null) {
  const raw = valor(id);
  if (raw === '') return vacio;
  const n = Number(raw);
  return Number.isFinite(n) ? n : vacio;
}

function fechaISO(id) {
  const raw = valor(id);
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function slug(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const gate = await requireRole(['agency', 'admin']);
if (!gate.ok) {
  window.location.href = gate.reason === 'no_session' ? '/app/login.html' : '/app/index.html';
} else {
  const profile = gate.profile;
  const supabase = getSupabase();
  document.getElementById('who').textContent = `${profile.email || ''} · ${profile.role}`;
  document.getElementById('titulo').textContent = editId ? 'Editar promoción' : 'Nueva promoción';

  if (profile.role === 'agency' && !profile.agency_id) {
    aviso('Tu perfil no tiene una agencia asignada. Pedile a un admin que te asigne agency_id.', 'error');
    form.querySelectorAll('input,select,textarea,button').forEach(el => { el.disabled = true; });
  } else {
    const { data: agencies, error: errorAg } = await supabase
      .from('agencies')
      .select('id,name')
      .eq('active', true)
      .order('name');

    if (errorAg) aviso(`Error cargando agencias: ${errorAg.message}`, 'error');

    if (profile.role === 'agency') {
      agencySelect.innerHTML = `<option value="${escapeHtml(profile.agency_id)}">${escapeHtml(profile.agency_id)}</option>`;
      agencySelect.value = profile.agency_id;
      agencySelect.disabled = true;
    } else {
      agencySelect.innerHTML = '<option value="">Seleccionar agencia</option>' + (agencies || [])
        .map(a => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name || a.id)}</option>`)
        .join('');
    }

    if (editId) {
      idInput.value = editId;
      idInput.disabled = true;
      const { data: p, error } = await supabase
        .from('promotions')
        .select('*')
        .eq('id', editId)
        .maybeSingle();

      if (error) {
        aviso(`Error cargando la promoción: ${error.message}`, 'error');
      } else if (!p) {
        aviso('No se encontró la promoción (o no tenés permiso para verla).', 'error');
        btnGuardar.disabled = true;
      } else {
        if (profile.role === 'agency' && p.agency_id !== profile.agency_id) {
          aviso('Esta promoción pertenece a otra agencia.', 'error');
          btnGuardar.disabled = true;
        } else {
          const campos = {
            name: p.name, destination: p.destination, status: p.status,
            departure_month: p.departure_month, departure_year: p.departure_year,
            departure_date: p.departure_date, duration_days: p.duration_days,
            transport: p.transport, price: p.price, currency: p.currency,
            price_basis: p.price_basis, cupo_total: p.cupo_total,
            cupo_reservado: p.cupo_reservado, cupo_bloqueado: p.cupo_bloqueado,
            source_url: p.source_url, image: p.image, taxes_fees_note: p.taxes_fees_note,
            description: p.description
          };
          Object.entries(campos).forEach(([k, v]) => {
            const el = document.getElementById(k);
            if (el && v !== null && v !== undefined) el.value = v;
          });
          agencySelect.value = p.agency_id || '';
          if (p.last_verified_at) {
            document.getElementById('last_verified_at').value = new Date(p.last_verified_at).toISOString().slice(0, 16);
          }
        }
      }
    } else {
      document.getElementById('last_verified_at').value = new Date().toISOString().slice(0, 16);
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      btnGuardar.disabled = true;
      aviso('Guardando...');

      const name = valor('name');
      if (!name) {
        aviso('El nombre del paquete es obligatorio.', 'error');
        btnGuardar.disabled = false;
        return;
      }
      const agencyId = profile.role === 'agency' ? profile.agency_id : valor('agency_id');
      if (!agencyId) {
        aviso('Seleccioná una agencia.', 'error');
        btnGuardar.disabled = false;
        return;
      }

      const payload = {
        name,
        agency_id: agencyId,
        destination: valor('destination') || null,
        status: valor('status') || 'paused',
        departure_month: numero('departure_month'),
        departure_year: numero('departure_year'),
        departure_date: valor('departure_date') || null,
        duration_days: numero('duration_days'),
        transport: valor('transport') || null,
        price: numero('price'),
        currency: valor('currency') || 'ARS',
        price_basis: valor('price_basis') || 'por persona',
        cupo_total: numero('cupo_total'),
        cupo_reservado: numero('cupo_reservado', 0),
        cupo_bloqueado: numero('cupo_bloqueado', 0),
        source_url: valor('source_url') || null,
        image: valor('image') || null,
        taxes_fees_note: valor('taxes_fees_note') || null,
        description: valor('description') || null,
        last_verified_at: fechaISO('last_verified_at') || new Date().toISOString()
      };

      let respuesta;
      if (editId) {
        respuesta = await supabase.from('promotions').update(payload).eq('id', editId);
      } else {
        const nuevoId = `${slug(name) || 'promocion'}-${Date.now().toString(36)}`;
        respuesta = await supabase.from('promotions').insert({ id: nuevoId, ...payload });
      }

      if (respuesta.error) {
        aviso(`No se pudo guardar: ${respuesta.error.message}`, 'error');
        btnGuardar.disabled = false;
        return;
      }

      window.location.href = 'promociones.html';
    });
  }
}

document.getElementById('logout').addEventListener('click', async () => {
  await signOut();
  window.location.href = '/app/login.html';
});
