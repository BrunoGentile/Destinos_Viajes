import { escaparHTML, formatearPrecio, mesNombre, urlWhatsApp } from './utils.js?v=2';

const PROMOTIONS_PATH = 'data/promotions.json';
const AGENCIES_PATH = 'data/agencies.json';

let promociones = [];
let agencias = [];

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

function getAgencia(id) {
    return agencias.find(a => a.id === id) || {};
}

function llenarSelectores() {
    const sels = ['sel1', 'sel2', 'sel3'];
    sels.forEach((sid, idx) => {
        const sel = document.getElementById(sid);
        if (!sel) return;
        sel.innerHTML = '<option value="">-- Seleccionar --</option>';
        promociones.filter(p => p.status === 'active').forEach(p => {
            const ag = getAgencia(p.agency_id);
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = `${p.name} | ${ag.name || ''} | ${(p.departure_month && p.departure_year) ? mesNombre(p.departure_month) + ' ' + p.departure_year : ''}`;
            sel.appendChild(opt);
        });
        // preseleccionar distintas
        if (idx < promociones.length && promociones[idx]) {
            sel.value = promociones[idx].id;
        }
    });
}

function renderComparacion() {
    const ids = [document.getElementById('sel1').value, document.getElementById('sel2').value, document.getElementById('sel3').value].filter(Boolean);
    const cont = document.getElementById('comparacionContainer');
    if (ids.length < 2) {
        cont.innerHTML = '<p style="text-align: center; color: #666;">Seleccioná al menos 2 promociones para comparar.</p>';
        return;
    }
    const items = ids.map(id => promociones.find(p => p.id === id)).filter(Boolean);
    const ags = items.map(p => getAgencia(p.agency_id));
    
    cont.innerHTML = `
        <div class="comparacion-grid">
            ${items.map((p, i) => {
                const ag = ags[i];
                const precio = formatearPrecio(p.price, p.currency, p.price_basis);
                const mesAno = (p.departure_month && p.departure_year) ? `${mesNombre(p.departure_month)} ${p.departure_year}` : (p.departure_date || '');
                const duracion = (p.duration_days !== undefined || p.duration_nights !== undefined) ? 
                    `${p.duration_days || ''}${p.duration_days ? ' días' : ''} ${p.duration_nights ? '/ ' + p.duration_nights + ' noches' : ''}`.trim() : '';
                const wsp = urlWhatsApp('5491139020871', { ...p, agency_name: ag.name });
                return `
                    <div class="comp-card">
                        <div class="comp-header">${escaparHTML(p.name || 'Promo')}</div>
                        <div class="comp-body">
                            <div class="comp-item"><span class="comp-label">Agencia</span><span class="comp-valor">${escaparHTML(ag.name || '')}</span></div>
                            <div class="comp-item"><span class="comp-label">Destino</span><span class="comp-valor">${escaparHTML(p.destination || '')}</span></div>
                            <div class="comp-item"><span class="comp-label">Fecha de salida</span><span class="comp-valor">${escaparHTML(mesAno)}</span></div>
                            <div class="comp-item"><span class="comp-label">Duración</span><span class="comp-valor">${escaparHTML(duracion)}</span></div>
                            <div class="comp-item"><span class="comp-label">Transporte</span><span class="comp-valor">${escaparHTML(p.transport || '')}</span></div>
                            <div class="comp-item"><span class="comp-label">Alojamiento</span><span class="comp-valor">${escaparHTML(p.hotel || p.accommodation_type || '')}</span></div>
                            <div class="comp-item"><span class="comp-label">Régimen comidas</span><span class="comp-valor">${escaparHTML(p.meals || '')}</span></div>
                            <div class="comp-item"><span class="comp-label">Precio publicado</span><span class="comp-valor">${precio}</span></div>
                            <div class="comp-item"><span class="comp-label">Moneda / Base tarifaria</span><span class="comp-valor">${escaparHTML(p.currency || 'ARS')} / ${escaparHTML(p.price_basis || 'por persona')}</span></div>
                            <div class="comp-item"><span class="comp-label">Tasas / Impuestos</span><span class="comp-valor">${escaparHTML(p.taxes_fees_note || 'Consultar')}</span></div>
                            <div class="comp-item"><span class="comp-label">Financiación</span><span class="comp-valor">${escaparHTML(p.financing || 'Consultar')}</span></div>
                            <div class="comp-item"><span class="comp-label">Servicios incluidos</span><span class="comp-valor">${escaparHTML(p.services_included || 'Consultar')}</span></div>
                            <div class="comp-item"><span class="comp-label">Última actualización</span><span class="comp-valor">${p.updated_at ? new Date(p.updated_at).toLocaleDateString('es-AR') : (p.last_verified_at ? new Date(p.last_verified_at).toLocaleDateString('es-AR') : 'Desconocida')}</span></div>
                            <div style="margin-top: 0.5rem;">
                                <a class="btn-small btn-wsp" href="${wsp}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
                                <a class="btn-small btn-detalle" href="detalle.html?id=${encodeURIComponent(p.id)}" style="margin-left: 0.3rem;">Ver detalle</a>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
        <div class="aviso" style="margin-top: 1rem;">
            <strong>Importante:</strong> Los precios se muestran en su moneda y base originales. No se sumaron ni homogeneizaron. Las diferencias deben leerse teniendo en cuenta moneda, base tarifaria, tasas/impuestos y servicios incluidos.
        </div>
    `;
}

function init() {
    cargarDatos().then(() => {
        llenarSelectores();
        document.getElementById('btnComparar').addEventListener('click', renderComparacion);
        document.getElementById('btnLimpiarComp').addEventListener('click', () => {
            ['sel1', 'sel2', 'sel3'].forEach(sid => {
                document.getElementById(sid).value = '';
            });
            document.getElementById('comparacionContainer').innerHTML = '';
        });
    });
}

init();
