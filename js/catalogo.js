import { escaparHTML, normalizarTexto, formatearPrecio, mesNombre, numeroMes, urlWhatsApp } from './utils.js?v=2';

const PROMOTIONS_PATH = 'data/promotions.json';
const AGENCIES_PATH = 'data/agencies.json';

let promociones = [];
let agencias = [];

async function cargarDatos() {
    try {
        const [respProm, respAg] = await Promise.all([
            fetch(PROMOTIONS_PATH + '?t=' + Date.now()),
            fetch(AGENCIES_PATH + '?t=' + Date.now())
        ]);
        if (respProm.ok) promociones = await respProm.json();
        if (respAg.ok) agencias = await respAg.json();
    } catch (e) {
        console.warn('Error cargando datos locales:', e);
    }
}

function getAgenciaNombre(id) {
    const ag = agencias.find(a => a.id === id);
    return ag ? ag.name : id || 'Desconocida';
}

function coincideTransporte(valor, filtro) {
    const t = normalizarTexto(valor)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    if (!t) return false;
    if (filtro === 'avion') return /aereo|avion/.test(t);
    if (filtro === 'bus') return /bus|semi|cama|micro|colectivo/.test(t);
    if (filtro === 'crucero') return t.includes('crucero');
    if (filtro === 'otro') return !/aereo|avion|bus|semi|cama|micro|colectivo|crucero/.test(t);
    return true;
}

function cumpleFiltros(p) {
    const mes = Number(document.getElementById('filtroMes').value) || 0;
    const ano = document.getElementById('filtroAno').value;
    const destino = document.getElementById('filtroDestino').value.toLowerCase().trim();
    const agencia = document.getElementById('filtroAgencia').value;
    const transporte = document.getElementById('filtroTransporte').value.toLowerCase();
    const precioMin = Number(document.getElementById('filtroPrecioMin').value) || 0;
    const precioMax = Number(document.getElementById('filtroPrecioMax').value) || Infinity;
    const hayFiltroPrecio = precioMin > 0 || precioMax < Infinity;
    const moneda = document.getElementById('filtroMoneda').value;

    if (p.status && p.status !== 'active') return false;

    if (mes) {
        const mesPromo = numeroMes(p.departure_month) || numeroMes(p.departure_date);
        if (mesPromo !== mes) return false;
    }
    const anioPromo = p.departure_year || String(p.departure_date || '').slice(0, 4);
    if (ano && String(anioPromo || '') !== ano) return false;

    if (destino) {
        const d = (p.destination || p.name || '').toLowerCase();
        if (!d.includes(destino)) return false;
    }
    if (agencia && p.agency_id !== agencia) return false;
    if (transporte && !coincideTransporte(p.transport, transporte)) return false;

    if (hayFiltroPrecio) {
        if (p.price === null || p.price === undefined || p.price === '') return false;
        const pr = Number(p.price);
        if (isNaN(pr) || pr < precioMin || pr > precioMax) return false;
    }
    if (moneda && (p.currency || 'ARS').toUpperCase() !== moneda) return false;
    return true;
}

function keyOrden(p) {
    const orden = document.getElementById('filtroOrden').value;
    if (orden === 'precio_asc' || orden === 'precio_desc') {
        const pr = p.price === '' || p.price === null || p.price === undefined ? 999999999 : Number(p.price);
        const cmpKey = `${(p.currency || 'ARS').toUpperCase()}_${(p.price_basis || 'por persona').toLowerCase()}`;
        return { tipo: 'precio', val: isNaN(pr) ? 999999999 : pr, keyCmp: cmpKey, asc: orden === 'precio_asc' };
    }
    if (orden === 'duracion') {
        return { tipo: 'num', val: Number(p.duration_days || 0) };
    }
    if (orden === 'actualizacion') {
        const t = p.last_verified_at || p.updated_at || p.created_at || '';
        return { tipo: 'str', val: t };
    }
    // fecha salida (acepta meses numéricos, nombres y fechas ISO)
    const fecha = normalizarTexto(p.departure_date);
    const y = Number(p.departure_year || fecha.slice(0, 4) || 0);
    const m = numeroMes(p.departure_month) || numeroMes(fecha);
    const d = fecha ? (Number(fecha.slice(8, 10)) || 1) : 1;
    return { tipo: 'fecha', val: y * 10000 + m * 100 + d };
}

function ordenarPromos(lista) {
    const orden = document.getElementById('filtroOrden').value;
    if (orden !== 'precio_asc' && orden !== 'precio_desc') {
        return [...lista].sort((a, b) => {
            const ka = keyOrden(a), kb = keyOrden(b);
            if (ka.tipo === 'fecha') return kb.val - ka.val; // por defecto? mejor ascendente por fecha salida
            if (ka.tipo === 'num') return kb.val - ka.val;
            if (ka.tipo === 'str') return (kb.val || '').localeCompare(ka.val || '');
            return 0;
        });
    }
    // precios: solo comparar equivalentes (misma moneda + misma base)
    const grupos = new Map();
    lista.forEach(p => {
        const k = `${(p.currency || 'ARS').toUpperCase()}|${(p.price_basis || 'por persona').toLowerCase()}`;
        if (!grupos.has(k)) grupos.set(k, []);
        grupos.get(k).push(p);
    });
    const resultado = [];
    for (const [k, items] of grupos) {
        items.sort((a, b) => {
            const pa = a.price === '' || a.price === null ? Infinity : Number(a.price);
            const pb = b.price === '' || b.price === null ? Infinity : Number(b.price);
            const va = isNaN(pa) ? Infinity : pa;
            const vb = isNaN(pb) ? Infinity : pb;
            return orden === 'precio_asc' ? va - vb : vb - va;
        });
        resultado.push(...items);
    }
    return resultado;
}

function renderPromociones() {
    const container = document.getElementById('promocionesContainer');
    const sinRes = document.getElementById('sinResultados');
    const cargando = document.getElementById('cargando');
    const contador = document.getElementById('contadorResultados');
    if (cargando) cargando.style.display = 'none';
    
    let filtradas = promociones.filter(cumpleFiltros);
    filtradas = ordenarPromos(filtradas);
    
    contador.textContent = `${filtradas.length} ${filtradas.length === 1 ? 'promoción' : 'promociones'} encontrada${filtradas.length === 1 ? '' : 's'}`;
    
    if (filtradas.length === 0) {
        container.innerHTML = '';
        sinRes.style.display = 'block';
        return;
    }
    sinRes.style.display = 'none';
    
    container.innerHTML = filtradas.map(p => {
        const nombre = escaparHTML(p.name || 'Promoción');
        const destino = escaparHTML(p.destination || '');
        const agencia = escaparHTML(getAgenciaNombre(p.agency_id));
        const img = p.image || (p.images && p.images[0]) || '';
        const precio = formatearPrecio(p.price, p.currency, p.price_basis);
        const mesAno = (p.departure_month && p.departure_year) ? `${mesNombre(p.departure_month)} ${p.departure_year}` : '';
        const duracion = (p.duration_days || p.duration_nights) ? `${p.duration_days || ''}${p.duration_days ? ' días' : ''} ${p.duration_nights ? '/ ' + p.duration_nights + ' noches' : ''}`.trim() : '';
        const transporte = escaparHTML(p.transport || '');
        const hotel = escaparHTML(p.hotel || '');
        const actualizado = p.last_verified_at ? new Date(p.last_verified_at).toLocaleDateString('es-AR') : (p.updated_at ? new Date(p.updated_at).toLocaleDateString('es-AR') : '');
        const fichaUrl = `detalle.html?id=${encodeURIComponent(p.id)}`;
        const wspUrl = urlWhatsApp('5491139020871', {
            ...p,
            agency_name: getAgenciaNombre(p.agency_id)
        });
        
        return `
            <article class="promo-card">
                <img class="promo-img" src="${escaparHTML(img || 'https://picsum.photos/seed/' + encodeURIComponent(p.id) + '/600/400')}" alt="${nombre}" loading="lazy" onerror="this.onerror=null;this.src='https://picsum.photos/seed/${encodeURIComponent(p.id)}/600/400'">
                <div class="promo-body">
                    <h3 class="promo-titulo">${nombre}</h3>
                    ${destino ? `<div class="promo-meta"><div class="promo-meta-item">📍 ${destino}</div></div>` : ''}
                    <div class="promo-empresa">🏢 ${agencia}</div>
                    <div class="promo-meta">
                        ${mesAno ? `<div class="promo-meta-item">📅 ${mesAno}</div>` : ''}
                        ${duracion ? `<div class="promo-meta-item">⏱️ ${duracion}</div>` : ''}
                        ${transporte ? `<div class="promo-meta-item">✈️ ${transporte}</div>` : ''}
                        ${hotel ? `<div class="promo-meta-item">🏨 ${hotel}</div>` : ''}
                    </div>
                    <div class="promo-precio">${precio}</div>
                    ${actualizado ? `<div style="font-size: 0.75rem; color: #999;">Actualizado: ${actualizado}</div>` : ''}
                    ${p.taxes_fees_note ? `<div style="font-size: 0.75rem; color: #777;">${escaparHTML(p.taxes_fees_note)}</div>` : ''}
                    <div class="promo-botones">
                        <a class="btn-small btn-detalle" href="${fichaUrl}">Ver detalles</a>
                        <a class="btn-small btn-wsp" href="${wspUrl}" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>
                    </div>
                </div>
            </article>
        `;
    }).join('');
}

function llenarFiltrosAgencias() {
    const sel = document.getElementById('filtroAgencia');
    if (!sel) return;
    sel.innerHTML = '<option value="">Todas</option>';
    agencias.forEach(a => {
        if (!a.active) return;
        const opt = document.createElement('option');
        opt.value = a.id;
        opt.textContent = a.name;
        sel.appendChild(opt);
    });
}

function inicializarFiltros() {
    const inputs = ['filtroMes', 'filtroAno', 'filtroDestino', 'filtroAgencia', 'filtroTransporte', 'filtroPrecioMin', 'filtroPrecioMax', 'filtroMoneda', 'filtroOrden'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', renderPromociones);
            el.addEventListener('input', renderPromociones);
        }
    });
    const btn = document.getElementById('btnLimpiar');
    if (btn) {
        btn.addEventListener('click', () => {
            document.getElementById('filtroMes').value = '';
            document.getElementById('filtroAno').value = '';
            document.getElementById('filtroDestino').value = '';
            document.getElementById('filtroAgencia').value = '';
            document.getElementById('filtroTransporte').value = '';
            document.getElementById('filtroPrecioMin').value = '';
            document.getElementById('filtroPrecioMax').value = '';
            document.getElementById('filtroMoneda').value = '';
            document.getElementById('filtroOrden').value = 'fecha_salida';
            renderPromociones();
        });
    }
}

async function init() {
    await cargarDatos();
    llenarFiltrosAgencias();
    inicializarFiltros();
    renderPromociones();
}

init();
