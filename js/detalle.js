import { escaparHTML, formatearPrecio, formatearCupo, mesNombre, urlWhatsApp, normalizarTexto } from './utils.js?v=2';
import { cargarCatalogo } from './data-source.js?v=1';

let promociones = [];
let agencias = [];

async function cargarDatos() {
    try {
        const datos = await cargarCatalogo();
        promociones = Array.isArray(datos.promotions) ? datos.promotions : [];
        agencias = Array.isArray(datos.agencies) ? datos.agencies : [];
    } catch (e) {
        console.warn('Error cargando catálogo:', e);
    }
}

function getAgencia(id) {
    return agencias.find(a => a.id === id) || {};
}

function obtenerId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id') || '';
}

function render() {
    const id = obtenerId();
    const p = promociones.find(x => x.id === id);
    const cont = document.getElementById('detalleContenido');
    if (!p) {
        cont.innerHTML = '<p>No se encontró la promoción.</p>';
        return;
    }
    const ag = getAgencia(p.agency_id);
    const img = p.image || (p.images && p.images[0]) || '';
    const precio = formatearPrecio(p.price, p.currency, p.price_basis);
    const cupo = formatearCupo(p);
    const mesAno = (p.departure_month && p.departure_year) ? `${mesNombre(p.departure_month)} ${p.departure_year}` : (p.departure_date || '');
    const duracion = (p.duration_days !== undefined || p.duration_nights !== undefined) ? 
        `${p.duration_days !== undefined ? p.duration_days + ' días' : ''} ${p.duration_nights !== undefined ? p.duration_nights + ' noches' : ''}`.trim() : '';
    const wsp = urlWhatsApp('5491139020871', { ...p, agency_name: ag.name });
    
    cont.innerHTML = `
        ${img ? `<img class="detalle-img" src="${escaparHTML(img)}" alt="${escaparHTML(p.name)}">` : ''}
        <h1 class="detalle-titulo">${escaparHTML(p.name || 'Promoción')}</h1>
        ${p.destination ? `<p><strong>Destino:</strong> ${escaparHTML(p.destination)}</p>` : ''}
        ${ag.name ? `<p><strong>Agencia:</strong> ${escaparHTML(ag.name)} ${ag.website ? `- <a href="${escaparHTML(ag.website)}" target="_blank" rel="noopener">Sitio oficial</a>` : ''}</p>` : ''}
        
        <div class="aviso">La información mostrada puede no estar actualizada. Verificá precio, disponibilidad y condiciones antes de contratar. No afirmamos que la promoción siga vigente.</div>
        
        <div class="detalle-grid">
            <div class="detalle-seccion">
                <h3>Salida y duración</h3>
                ${mesAno ? `<div><strong>Fecha/mes de salida:</strong> ${escaparHTML(mesAno)}</div>` : ''}
                ${p.departure_place ? `<div><strong>Lugar de salida:</strong> ${escaparHTML(p.departure_place)}</div>` : ''}
                ${duracion ? `<div><strong>Duración:</strong> ${duracion}</div>` : ''}
                ${p.transport ? `<div><strong>Transporte:</strong> ${escaparHTML(p.transport)}</div>` : ''}
            </div>
            <div class="detalle-seccion">
                <h3>Alojamiento y comidas</h3>
                ${p.hotel ? `<div><strong>Hotel:</strong> ${escaparHTML(p.hotel)}</div>` : ''}
                ${p.accommodation_type ? `<div><strong>Tipo de alojamiento:</strong> ${escaparHTML(p.accommodation_type)}</div>` : ''}
                ${p.meals ? `<div><strong>Régimen de comidas:</strong> ${escaparHTML(p.meals)}</div>` : ''}
            </div>
            <div class="detalle-seccion">
                <h3>Precio y condiciones</h3>
                <div><strong>Precio publicado:</strong> ${precio}</div>
                ${p.currency || p.price_basis ? `<div><strong>Moneda/Base:</strong> ${escaparHTML(p.currency || 'ARS')} / ${escaparHTML(p.price_basis || 'por persona')}</div>` : ''}
                ${p.taxes_fees_note ? `<div><strong>Tasas, impuestos y cargos adicionales:</strong> ${escaparHTML(p.taxes_fees_note)}</div>` : ''}
                ${p.financing ? `<div><strong>Financiación:</strong> ${escaparHTML(p.financing)}</div>` : ''}
                ${p.availability ? `<div><strong>Disponibilidad:</strong> ${escaparHTML(p.availability)}</div>` : ''}
                ${cupo ? `<div>${escaparHTML(cupo)}</div>` : ''}
            </div>
        </div>
        
        ${p.description ? `<div class="detalle-seccion"><h3>Descripción</h3><p>${escaparHTML(p.description)}</p></div>` : ''}
        ${p.itinerary ? `<div class="detalle-seccion"><h3>Itinerario</h3><div style="white-space: pre-wrap;">${escaparHTML(p.itinerary)}</div></div>` : ''}
        ${p.services_included || p.services_not_included ? `<div class="detalle-grid">
            ${p.services_included ? `<div class="detalle-seccion"><h3>Servicios incluidos</h3><div style="white-space: pre-wrap;">${escaparHTML(p.services_included)}</div></div>` : ''}
            ${p.services_not_included ? `<div class="detalle-seccion"><h3>Servicios no incluidos</h3><div style="white-space: pre-wrap;">${escaparHTML(p.services_not_included)}</div></div>` : ''}
        </div>` : ''}
        ${p.cancellation_conditions ? `<div class="detalle-seccion"><h3>Condiciones de cancelación/contratación</h3><div style="white-space: pre-wrap;">${escaparHTML(p.cancellation_conditions)}</div></div>` : ''}
        
        <div style="margin-top: 1rem; font-size: 0.85rem; color: #777;">
            ${p.source_url ? `<div>Enlace original: <a href="${escaparHTML(p.source_url)}" target="_blank" rel="noopener">Ver en sitio de la agencia</a></div>` : ''}
            ${p.last_verified_at ? `<div>Última verificación: ${new Date(p.last_verified_at).toLocaleString('es-AR')}</div>` : ''}
            ${p.updated_at ? `<div>Última actualización: ${new Date(p.updated_at).toLocaleString('es-AR')}</div>` : ''}
        </div>
        
        <div class="app-actions-inline" style="margin-top:1rem;">
            ${p.price != null && p.currency ? `<a class="btn-wsp-grande" href="reservar.html?id=${encodeURIComponent(p.id)}">Reservar y pagar online</a>` : ''}
            <a class="btn-wsp-grande" href="${wsp}" target="_blank" rel="noopener noreferrer">Consultar por WhatsApp</a>
        </div>
    `;
}

async function init() {
    await cargarDatos();
    render();
}

init();
