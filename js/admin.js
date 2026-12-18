const PROMOTIONS_PATH = 'data/promotions.json';
const AGENCIES_PATH = 'data/agencies.json';
const ADMIN_KEY = 'dyv_admin_auth_v1';

let agencias = [];
let promociones = [];
let authOk = false;

function checkAuth() {
    const v = localStorage.getItem(ADMIN_KEY);
    authOk = !!v;
    document.getElementById('loginAdmin').style.display = authOk ? 'none' : 'block';
    document.getElementById('panelAdmin').style.display = authOk ? 'block' : 'none';
}

function login() {
    localStorage.setItem(ADMIN_KEY, 'true');
    checkAuth();
    cargarDatos().then(renderTodo);
}

function logout() {
    localStorage.removeItem(ADMIN_KEY);
    checkAuth();
}

async function cargarDatos() {
    try {
        const [rp, ra] = await Promise.all([
            fetch(PROMOTIONS_PATH + '?t=' + Date.now()),
            fetch(AGENCIES_PATH + '?t=' + Date.now())
        ]);
        if (rp.ok) promociones = await rp.json();
        if (ra.ok) agencias = await ra.json();
    } catch (e) {
        console.warn(e);
    }
}

function guardarAgencias() {
    // Nota: en entorno estático no podemos persistir al servidor. 
    // Mostramos aviso. Para persistencia real usar Apps Script o Supabase (env vars).
    alert('En esta versión estática, los cambios se muestran localmente. Para que persistan entre dispositivos, configurar backend (Apps Script/Supabase).');
}

function guardarPromociones() {
    alert('En esta versión estática, los cambios se muestran localmente. Configurar backend para persistencia compartida.');
}

function uuid() {
    return 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
}

// Tabs
function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const t = btn.dataset.tab;
            document.getElementById(t).classList.add('active');
        });
    });
}

function renderAgencias() {
    const sel = document.getElementById('promoAgencia');
    if (sel) {
        sel.innerHTML = '<option value="">-- Seleccionar --</option>';
        agencias.forEach(a => {
            const opt = document.createElement('option');
            opt.value = a.id;
            opt.textContent = a.name;
            sel.appendChild(opt);
        });
    }
    const lista = document.getElementById('listaAgencias');
    if (!lista) return;
    lista.innerHTML = agencias.map(a => `
        <div class="lista-item">
            <div class="lista-item-info">
                <strong>${a.name}</strong> (${a.id})<br>
                ${a.website ? `<small>${a.website}</small><br>` : ''}
                ${a.description ? `<small>${a.description}</small><br>` : ''}
                <small>Activa: ${a.active ? 'Sí' : 'No'}</small>
            </div>
            <div class="lista-item-acciones">
                <button class="btn-action btn-editar" data-id="${a.id}">Editar</button>
                <button class="btn-action btn-eliminar" data-id="${a.id}">Eliminar</button>
            </div>
        </div>
    `).join('');
    lista.querySelectorAll('.btn-editar').forEach(btn => btn.addEventListener('click', () => editarAgencia(btn.dataset.id)));
    lista.querySelectorAll('.btn-eliminar').forEach(btn => btn.addEventListener('click', () => eliminarAgencia(btn.dataset.id)));
}

function editarAgencia(id) {
    const a = agencias.find(x => x.id === id);
    if (!a) return;
    document.getElementById('agenciaId').value = a.id;
    document.getElementById('agId').value = a.id;
    document.getElementById('agId').disabled = true;
    document.getElementById('agNombre').value = a.name || '';
    document.getElementById('agWebsite').value = a.website || '';
    document.getElementById('agLogo').value = a.logo || '';
    document.getElementById('agDescripcion').value = a.description || '';
    document.getElementById('agActiva').value = a.active ? 'true' : 'false';
}

function eliminarAgencia(id) {
    if (!confirm('¿Eliminar agencia?')) return;
    agencias = agencias.filter(x => x.id !== id);
    renderAgencias();
    guardarAgencias();
}

function limpiarAgencia() {
    document.getElementById('formAgencia').reset();
    document.getElementById('agenciaId').value = '';
    document.getElementById('agId').disabled = false;
}

function guardarAgenciaForm(e) {
    e.preventDefault();
    const idOriginal = document.getElementById('agenciaId').value;
    const id = document.getElementById('agId').value.trim();
    const nombre = document.getElementById('agNombre').value.trim();
    if (!id || !nombre) return;
    const ag = {
        id,
        name: nombre,
        website: document.getElementById('agWebsite').value.trim(),
        logo: document.getElementById('agLogo').value.trim(),
        description: document.getElementById('agDescripcion').value.trim(),
        active: document.getElementById('agActiva').value === 'true'
    };
    if (idOriginal) {
        const idx = agencias.findIndex(x => x.id === idOriginal);
        if (idx >= 0) agencias[idx] = ag;
    } else {
        if (!agencias.find(x => x.id === ag.id)) agencias.push(ag);
    }
    limpiarAgencia();
    renderAgencias();
    guardarAgencias();
}

function estadoClase(s) {
    switch (s) {
        case 'active': return 'estado-activa';
        case 'paused': return 'estado-pausada';
        case 'expired': return 'estado-vencida';
        case 'archived': return 'estado-archivada';
        default: return '';
    }
}
function estadoTexto(s) {
    switch (s) {
        case 'active': return 'Activa';
        case 'paused': return 'Pausada';
        case 'expired': return 'Vencida';
        case 'archived': return 'Archivada';
        default: return s || '';
    }
}

function renderPromos() {
    const lista = document.getElementById('listaPromos');
    if (!lista) return;
    lista.innerHTML = promociones.map(p => {
        const ag = agencias.find(a => a.id === p.agency_id);
        const mesAno = (p.departure_month && p.departure_year) ? `${p.departure_month}/${p.departure_year}` : '';
        return `
            <div class="lista-item">
                <div class="lista-item-info">
                    <strong>${p.name}</strong><br>
                    <small>${ag ? ag.name : ''} ${p.destination ? ' - ' + p.destination : ''} ${mesAno ? ' - ' + mesAno : ''}</small><br>
                    <small>Precio: ${p.price !== '' && p.price !== null ? (p.price + ' ' + (p.currency||'ARS')) : 'Consultar'} ${p.price_basis ? '('+p.price_basis+')' : ''}</small><br>
                    <small class="${estadoClase(p.status)}">Estado: ${estadoTexto(p.status)}</small>
                    ${p.last_verified_at ? `<br><small>Verif.: ${p.last_verified_at}</small>` : ''}
                </div>
                <div class="lista-item-acciones">
                    <button class="btn-action btn-editar" data-id="${p.id}">Editar</button>
                    <button class="btn-action btn-eliminar" data-id="${p.id}">Eliminar</button>
                </div>
            </div>
        `;
    }).join('');
    lista.querySelectorAll('.btn-editar').forEach(btn => btn.addEventListener('click', () => editarPromo(btn.dataset.id)));
    lista.querySelectorAll('.btn-eliminar').forEach(btn => btn.addEventListener('click', () => eliminarPromo(btn.dataset.id)));
}

function editarPromo(id) {
    const p = promociones.find(x => x.id === id);
    if (!p) return;
    document.getElementById('promoId').value = p.id;
    document.getElementById('promoAgencia').value = p.agency_id || '';
    document.getElementById('promoNombre').value = p.name || '';
    document.getElementById('promoDestino').value = p.destination || '';
    document.getElementById('promoRegion').value = p.region || '';
    document.getElementById('promoPais').value = p.country || 'Argentina';
    document.getElementById('promoMes').value = p.departure_month || '';
    document.getElementById('promoAno').value = p.departure_year || '2026';
    document.getElementById('promoFecha').value = p.departure_date || '';
    document.getElementById('promoDias').value = p.duration_days || '';
    document.getElementById('promoNoches').value = p.duration_nights || '';
    document.getElementById('promoTransporte').value = p.transport || '';
    document.getElementById('promoPrecio').value = p.price || '';
    document.getElementById('promoMoneda').value = p.currency || 'ARS';
    document.getElementById('promoBase').value = p.price_basis || 'por persona';
    document.getElementById('promoTasas').value = p.taxes_fees_note || '';
    document.getElementById('promoHotel').value = p.hotel || '';
    document.getElementById('promoComidas').value = p.meals || '';
    document.getElementById('promoAlojTipo').value = p.accommodation_type || '';
    document.getElementById('promoSalidaLugar').value = p.departure_place || '';
    document.getElementById('promoFinanciacion').value = p.financing || '';
    document.getElementById('promoDisponibilidad').value = p.availability || '';
    document.getElementById('promoDescripcion').value = p.description || '';
    document.getElementById('promoItinerario').value = p.itinerary || '';
    document.getElementById('promoIncluidos').value = p.services_included || '';
    document.getElementById('promoNoIncluidos').value = p.services_not_included || '';
    document.getElementById('promoCancelacion').value = p.cancellation_conditions || '';
    document.getElementById('promoImg').value = p.image || (p.images && p.images[0]) || '';
    document.getElementById('promoOrigen').value = p.source_url || '';
    document.getElementById('promoEstado').value = p.status || 'active';
    document.getElementById('promoDestacada').value = p.featured ? 'true' : 'false';
    document.getElementById('promoDescVerif').value = p.discount_verified ? 'true' : 'false';
    document.querySelector('.tab-btn[data-tab="tabPromos"]').click();
}

function eliminarPromo(id) {
    if (!confirm('¿Eliminar promoción?')) return;
    promociones = promociones.filter(x => x.id !== id);
    renderPromos();
    guardarPromociones();
}

function limpiarPromo() {
    document.getElementById('formPromo').reset();
    document.getElementById('promoId').value = '';
    document.getElementById('promoAno').value = '2026';
}

function guardarPromoForm(e) {
    e.preventDefault();
    const idOriginal = document.getElementById('promoId').value;
    const agId = document.getElementById('promoAgencia').value;
    const nombre = document.getElementById('promoNombre').value.trim();
    const destino = document.getElementById('promoDestino').value.trim();
    if (!agId || !nombre || !destino) {
        alert('Agencia, nombre y destino son obligatorios');
        return;
    }
    const now = new Date().toISOString();
    const p = {
        id: idOriginal || uuid(),
        agency_id: agId,
        name: nombre,
        destination: destino,
        region: document.getElementById('promoRegion').value.trim(),
        country: document.getElementById('promoPais').value.trim() || 'Argentina',
        departure_month: document.getElementById('promoMes').value ? Number(document.getElementById('promoMes').value) : null,
        departure_year: document.getElementById('promoAno').value ? Number(document.getElementById('promoAno').value) : null,
        departure_date: document.getElementById('promoFecha').value.trim(),
        duration_days: document.getElementById('promoDias').value ? Number(document.getElementById('promoDias').value) : null,
        duration_nights: document.getElementById('promoNoches').value ? Number(document.getElementById('promoNoches').value) : null,
        transport: document.getElementById('promoTransporte').value.trim(),
        price: document.getElementById('promoPrecio').value === '' ? null : Number(document.getElementById('promoPrecio').value),
        currency: document.getElementById('promoMoneda').value,
        price_basis: document.getElementById('promoBase').value,
        taxes_fees_note: document.getElementById('promoTasas').value.trim(),
        hotel: document.getElementById('promoHotel').value.trim(),
        meals: document.getElementById('promoComidas').value.trim(),
        accommodation_type: document.getElementById('promoAlojTipo').value.trim(),
        departure_place: document.getElementById('promoSalidaLugar').value.trim(),
        financing: document.getElementById('promoFinanciacion').value.trim(),
        availability: document.getElementById('promoDisponibilidad').value.trim(),
        description: document.getElementById('promoDescripcion').value.trim(),
        itinerary: document.getElementById('promoItinerario').value.trim(),
        services_included: document.getElementById('promoIncluidos').value.trim(),
        services_not_included: document.getElementById('promoNoIncluidos').value.trim(),
        cancellation_conditions: document.getElementById('promoCancelacion').value.trim(),
        image: document.getElementById('promoImg').value.trim(),
        images: document.getElementById('promoImg').value.trim() ? [document.getElementById('promoImg').value.trim()] : [],
        source_url: document.getElementById('promoOrigen').value.trim(),
        status: document.getElementById('promoEstado').value,
        featured: document.getElementById('promoDestacada').value === 'true',
        discount_verified: document.getElementById('promoDescVerif').value === 'true',
        last_verified_at: now,
        created_at: idOriginal ? (promociones.find(x => x.id === idOriginal)?.created_at || now) : now,
        updated_at: now
    };
    if (idOriginal) {
        const idx = promociones.findIndex(x => x.id === idOriginal);
        if (idx >= 0) promociones[idx] = p;
    } else {
        promociones.push(p);
    }
    limpiarPromo();
    renderPromos();
    guardarPromociones();
}

function renderTodo() {
    renderAgencias();
    renderPromos();
}

function init() {
    document.getElementById('btnLoginAdmin').addEventListener('click', login);
    document.getElementById('passAdmin').addEventListener('keypress', e => { if (e.key === 'Enter') login(); });
    document.getElementById('btnCerrarSesion').addEventListener('click', logout);
    document.getElementById('formAgencia').addEventListener('submit', guardarAgenciaForm);
    document.getElementById('btnLimpiarAg').addEventListener('click', limpiarAgencia);
    document.getElementById('formPromo').addEventListener('submit', guardarPromoForm);
    document.getElementById('btnLimpiarPromo').addEventListener('click', limpiarPromo);
    initTabs();
    checkAuth();
    if (authOk) {
        cargarDatos().then(renderTodo);
    }
}

init();
