/* ============================================================
   DESTINOS Y VIAJES - Home
   Fuente principal: data/promotions.json + data/agencies.json
   (mismo catálogo que catálogo.html, detalle.html y comparador.html)

   Opcional: si querés volver a alimentar la home desde tu propia
   Google Sheet, pegá la URL /exec en CONFIG.SHEETS_URL. Si está
   vacía o falla, se usa el catálogo local verificable.
   ============================================================ */

import { escaparHTML, normalizarTexto, formatearPrecio, mesNombre, urlWhatsApp } from './js/utils.js?v=2';
import { DATA_CONFIG } from './js/config.js?v=1';

const CONFIG = {
    // Fuente dinámica: se configura en js/config.js (DATA_CONFIG.SCRIPT_URL).
    // Si queda vacía o falla, se usa data/promotions.json como respaldo.
    SHEETS_URL: DATA_CONFIG.SCRIPT_URL,

    // URL independiente para el formulario de contacto.
    CONTACT_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbyHO5T8QSrCpE1XRdcoZ7ef1VLhoz6hug377tfi1yohgeSVQuUB_PyWkWJ5YtfES4LD/exec',

    INTERVALO_ACTUALIZACION: 300000,
    TAMANO_PAGINA: 12,
    PROMOS_POR_AGENCIA: 3,
    WHATSAPP_NUMERO: '5491139020871'
};

const RUTAS = {
    promociones: DATA_CONFIG.PROMOTIONS_PATH,
    agencias: DATA_CONFIG.AGENCIES_PATH
};

let catalogo = [];
let agencias = [];
let indiceMostrado = 0;
let ultimosDatosJSON = '';

/* ------------------------------------------------------------
   Utilidades
   ------------------------------------------------------------ */

function urlSegura(url) {
    const texto = normalizarTexto(url);
    if (!texto) return '#';
    try {
        const absoluta = new URL(texto, window.location.href);
        return ['http:', 'https:'].includes(absoluta.protocol) ? absoluta.href : '#';
    } catch (error) {
        return '#';
    }
}

function formatearFechaCorta(iso) {
    if (!iso) return '';
    const fecha = new Date(iso);
    return isNaN(fecha.getTime()) ? '' : fecha.toLocaleDateString('es-AR');
}

function fechaSalida(p) {
    if (p.departure_date) {
        const partes = String(p.departure_date).split('-').map(Number);
        if (partes.length === 3 && partes.every(n => !isNaN(n))) {
            const [anio, mes, dia] = partes;
            return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${anio}`;
        }
    }
    const mes = mesNombre(p.departure_month);
    if (mes) return `${mes}${p.departure_year ? ' ' + p.departure_year : ''}`;
    return '';
}

function duracionTexto(p) {
    const dias = Number(p.duration_days) || 0;
    const noches = Number(p.duration_nights) || 0;
    if (!dias && !noches) return '';
    if (dias && noches) return `${dias} días / ${noches} noches`;
    if (dias) return `${dias} días`;
    return `${noches} noches`;
}

function nombreAgencia(id) {
    const agencia = agencias.find(a => a.id === id);
    return agencia ? agencia.name : 'Agencia no identificada';
}

function imagenRespaldo(nombre) {
    const seed = encodeURIComponent(nombre || 'destino').replace(/'/g, '%27');
    return `https://picsum.photos/seed/${seed}/1200/800`;
}

// Convierte links de Google Drive a URLs de imagen directas (solo para Sheets opcional).
function convertirLinkDrive(url) {
    const texto = normalizarTexto(url);
    if (!texto || (!texto.includes('drive.google.com') && !texto.includes('docs.google.com'))) {
        return texto;
    }
    const matchArchivo = texto.match(/\/file\/d\/([\w-]+)/);
    const matchId = texto.match(/[?&]id=([\w-]+)/);
    const id = matchArchivo ? matchArchivo[1] : (matchId ? matchId[1] : null);
    return id ? `https://lh3.googleusercontent.com/d/${id}` : texto;
}

function obtenerImagen(viaje) {
    const imagen = normalizarTexto(viaje.imagen);
    if (imagen.startsWith('http')) return urlSegura(convertirLinkDrive(imagen));
    return imagenRespaldo(viaje.nombre);
}

function obtenerLink(viaje) {
    if (normalizarTexto(viaje.url)) return urlSegura(viaje.url);
    const destino = normalizarTexto(viaje.nombre) || 'este destino';
    const mensaje = encodeURIComponent(`Hola quiero más info ${destino}`);
    return `https://wa.me/${CONFIG.WHATSAPP_NUMERO}?text=${mensaje}`;
}

/* ------------------------------------------------------------
   Normalización (Sheets opcional)
   ------------------------------------------------------------ */

function obtenerValor(row, claves) {
    if (!row || typeof row !== 'object') return '';

    const normalizarClave = valor => normalizarTexto(valor)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '');

    const mapaClaves = new Map();
    Object.keys(row).forEach(key => mapaClaves.set(normalizarClave(key), row[key]));

    for (const clave of claves) {
        const normalizada = normalizarClave(clave);
        const valor = mapaClaves.get(normalizada);
        if (valor !== null && valor !== undefined && normalizarTexto(valor) !== '') {
            return normalizarTexto(valor);
        }
    }

    for (const clave of claves) {
        const normalizada = normalizarClave(clave);
        for (const [key, valor] of mapaClaves.entries()) {
            if ((key.includes(normalizada) || normalizada.includes(key)) && normalizarTexto(valor)) {
                return normalizarTexto(valor);
            }
        }
    }
    return '';
}

function mapearViajeDesdeFila(row) {
    const nombre = obtenerValor(row, ['nombre', 'destino', 'titulo', 'title', 'viaje', 'nombre del destino', 'destino de interes', 'destinointeres']);
    const precio = obtenerValor(row, ['precio', 'precio desde', 'valor', 'tarifa', 'costo', 'price', 'cost']);
    const descripcion = obtenerValor(row, ['descripcion', 'detalle', 'descripcion del paquete', 'observaciones', 'description']);
    const imagen = obtenerValor(row, ['imagen', 'img', 'foto', 'url imagen', 'image']);
    const url = obtenerValor(row, ['url', 'link', 'enlace', 'whatsapp', 'href']);
    const badge = obtenerValor(row, ['badge', 'categoria', 'tipo', 'paquete', 'category']);

    return {
        nombre: nombre || 'Sin nombre',
        precio,
        descripcion,
        imagen,
        url,
        badge: badge || 'Paquetes',
        whatsapp: url && url.includes('wa.me') ? urlSegura(url) : '',
        esDeSheet: true
    };
}

function normalizarViajes(resultado) {
    if (resultado == null) return [];

    if (typeof resultado === 'string') {
        try {
            return normalizarViajes(JSON.parse(resultado));
        } catch (error) {
            return [];
        }
    }

    if (Array.isArray(resultado)) {
        if (resultado.length && Array.isArray(resultado[0]) && !resultado[0].every(item => typeof item === 'string' && item.length < 100)) {
            return [];
        }
        if (resultado.length && Array.isArray(resultado[0])) {
            const [encabezados, ...filas] = resultado;
            return filas
                .map(fila => {
                    const objeto = {};
                    encabezados.forEach((encabezado, index) => { objeto[encabezado] = fila[index]; });
                    return mapearViajeDesdeFila(objeto);
                })
                .filter(v => v.nombre && v.nombre !== 'Sin nombre');
        }
        return resultado
            .map(item => item && typeof item === 'object' && !Array.isArray(item)
                ? mapearViajeDesdeFila(item)
                : { nombre: String(item), precio: '', descripcion: '', imagen: '', url: '', badge: 'Paquetes', esDeSheet: true })
            .filter(v => v.nombre && v.nombre !== 'Sin nombre');
    }

    if (resultado && typeof resultado === 'object') {
        const claves = ['data', 'rows', 'values', 'destinos', 'viajes', 'result', 'items', 'records'];
        for (const clave of claves) {
            if (Array.isArray(resultado[clave])) return normalizarViajes(resultado[clave]);
        }
        if (resultado.status === 'success' || resultado.status === 'ok' || resultado.success === true) {
            const data = resultado.data || resultado.rows || resultado.values || resultado.destinos || resultado.viajes;
            if (Array.isArray(data)) return normalizarViajes(data);
        }
        const primerValor = Object.values(resultado).find(valor => Array.isArray(valor));
        if (primerValor) return normalizarViajes(primerValor);
        const item = mapearViajeDesdeFila(resultado);
        return item.nombre && item.nombre !== 'Sin nombre' ? [item] : [];
    }

    return [];
}

async function cargarDesdeSheets() {
    const base = String(CONFIG.SHEETS_URL || '').trim();
    const separador = base.includes('?') ? '&' : '?';
    const respuesta = await fetch(`${base}${separador}action=catalog&t=${Date.now()}`);
    if (!respuesta.ok) throw new Error(`Sheet respondió ${respuesta.status}`);

    const payload = await respuesta.json();
    if (payload && payload.status === 'error') {
        throw new Error(payload.mensaje || 'Error del script');
    }

    // Nuevo formato: catálogo completo (promotions/agencies)
    if (payload && Array.isArray(payload.promotions)) {
        return {
            modo: 'script-catalogo',
            promociones: payload.promotions,
            agencias: Array.isArray(payload.agencies) ? payload.agencies : []
        };
    }

    // Compatibilidad: formato viejo (filas simples)
    const viajes = normalizarViajes(payload);
    return { modo: 'sheets', viajes };
}

/* ------------------------------------------------------------
   Catálogo local -> tarjetas de la home
   ------------------------------------------------------------ */

async function cargarCatalogoLocal() {
    const [respProm, respAg] = await Promise.all([
        fetch(`${RUTAS.promociones}?t=${Date.now()}`),
        fetch(`${RUTAS.agencias}?t=${Date.now()}`)
    ]);
    if (!respProm.ok) throw new Error(`No se pudo cargar ${RUTAS.promociones} (${respProm.status})`);
    if (!respAg.ok) throw new Error(`No se pudo cargar ${RUTAS.agencias} (${respAg.status})`);
    return {
        promociones: await respProm.json(),
        agencias: await respAg.json()
    };
}

function clavePromocion(p) {
    return p.id || p.source_url || `${p.agency_id || ''}-${p.name || ''}`;
}

function ordenarPromociones(lista) {
    return [...lista].sort((a, b) => {
        const ta = Date.parse(a.last_verified_at || a.updated_at || a.created_at || '') || 0;
        const tb = Date.parse(b.last_verified_at || b.updated_at || b.created_at || '') || 0;
        if (ta !== tb) return tb - ta;

        const fa = a.departure_date || '9999-12-31';
        const fb = b.departure_date || '9999-12-31';
        if (fa !== fb) return fa.localeCompare(fb);

        return String(b.id || '').localeCompare(String(a.id || ''));
    });
}

function prepararCatalogo(promociones, agenciasLocales) {
    const activas = (promociones || []).filter(p => !p.status || p.status === 'active');
    const ordenadas = ordenarPromociones(activas);
    const destacadas = [];
    const vistas = new Set();

    const agenciasActivas = (agenciasLocales || []).filter(a => a.active !== false);
    for (const agencia of agenciasActivas) {
        ordenadas
            .filter(p => p.agency_id === agencia.id)
            .slice(0, CONFIG.PROMOS_POR_AGENCIA)
            .forEach(p => {
                const clave = clavePromocion(p);
                if (vistas.has(clave)) return;
                vistas.add(clave);
                destacadas.push(p);
            });
    }

    for (const p of ordenadas) {
        if (destacadas.length >= CONFIG.TAMANO_PAGINA) break;
        const clave = clavePromocion(p);
        if (vistas.has(clave)) continue;
        vistas.add(clave);
        destacadas.push(p);
    }

    const resto = ordenadas.filter(p => !vistas.has(clavePromocion(p)));
    return [...destacadas, ...resto].map(p => mapearPromocion(p));
}

function mapearPromocion(p) {
    const agencia = nombreAgencia(p.agency_id);
    const salida = fechaSalida(p);
    const duracion = duracionTexto(p);
    const datos = [
        p.destination ? `📍 ${p.destination}` : '',
        salida ? `📅 ${salida}` : '',
        duracion ? `⏱️ ${duracion}` : '',
        p.transport ? `🚗 ${p.transport}` : '',
        p.hotel ? `🏨 ${p.hotel}` : '',
        p.availability ? `🎟️ ${p.availability}` : ''
    ].filter(Boolean);

    return {
        nombre: p.destination || p.name || 'Promoción',
        descripcion: datos.join(' · ') || 'Consultar condiciones con la agencia',
        imagen: p.image || (Array.isArray(p.images) ? p.images[0] : '') || '',
        precio: p.price,
        moneda: p.currency || 'ARS',
        base: p.price_basis || 'por persona',
        badge: agencia,
        url: `detalle.html?id=${encodeURIComponent(p.id || clavePromocion(p))}`,
        whatsapp: urlWhatsApp(CONFIG.WHATSAPP_NUMERO, { ...p, agency_name: agencia }),
        actualizado: p.last_verified_at || p.updated_at || p.created_at || ''
    };
}

/* ------------------------------------------------------------
   Renderizado
   ------------------------------------------------------------ */

function precioHome(viaje) {
    return formatearPrecio(viaje.precio, viaje.moneda || 'ARS', viaje.base || 'por persona');
}

function tarjetaHTML(viaje) {
    const nombre = escaparHTML(viaje.nombre || 'Promoción');
    const descripcion = escaparHTML(viaje.descripcion || 'Consultar condiciones con la agencia');
    const badge = escaparHTML(viaje.badge || 'Paquetes');
    const enlaceFicha = urlSegura(obtenerLink(viaje));
    const enlaceWsp = urlSegura(viaje.whatsapp || obtenerLink(viaje));
    const actualizado = formatearFechaCorta(viaje.actualizado);

    return `
        <article class="destination-card">
            <a class="destination-card-main" href="${enlaceFicha}" target="_blank" rel="noopener noreferrer">
                <img class="destination-img" src="${escaparHTML(obtenerImagen(viaje))}" alt="${nombre}" loading="lazy" onerror="this.onerror=null;this.src='${imagenRespaldo(viaje.nombre)}';">
                <div class="destination-info">
                    <span class="destination-badge">${badge}</span>
                    <h3>${nombre}</h3>
                    <p>${descripcion}</p>
                    <div class="price">${escaparHTML(precioHome(viaje))}</div>
                    ${actualizado ? `<div class="destination-updated">Actualizado: ${escaparHTML(actualizado)}</div>` : ''}
                </div>
            </a>
            <div class="destination-card-actions">
                <a class="btn-small btn-detalle" href="${enlaceFicha}" target="_blank" rel="noopener noreferrer">Ver ficha</a>
                <a class="btn-small btn-wsp" href="${enlaceWsp}" target="_blank" rel="noopener noreferrer">Consultar</a>
            </div>
        </article>
    `;
}

function actualizarInfo() {
    const info = document.getElementById('destinos-info');
    const boton = document.getElementById('btnVerMas');
    const mostradas = Math.min(indiceMostrado, catalogo.length);

    if (info) {
        if (!catalogo.length) {
            info.textContent = 'No hay promociones activas para mostrar. Probá recargar la página.';
        } else {
            info.textContent = `Mostrando ${mostradas} de ${catalogo.length} promociones activas. Orden de muestra, no ranking de precios.`;
        }
    }
    if (boton) boton.style.display = indiceMostrado < catalogo.length ? 'inline-block' : 'none';
}

function renderizarPagina() {
    const contenedor = document.getElementById('destinations-list');
    if (!contenedor) return;

    indiceMostrado = 0;
    if (!catalogo.length) {
        contenedor.innerHTML = '<p class="destinos-vacio">No se pudieron cargar promociones. Abrí el <a href="catalogo.html">catálogo completo</a> o intentá de nuevo.</p>';
        actualizarInfo();
        return;
    }

    const primeraPagina = catalogo.slice(0, CONFIG.TAMANO_PAGINA);
    indiceMostrado = primeraPagina.length;
    contenedor.innerHTML = primeraPagina.map(tarjetaHTML).join('');
    actualizarInfo();
}

function mostrarMas() {
    const contenedor = document.getElementById('destinations-list');
    if (!contenedor || indiceMostrado >= catalogo.length) return;

    const siguientes = catalogo.slice(indiceMostrado, indiceMostrado + CONFIG.TAMANO_PAGINA);
    indiceMostrado += siguientes.length;
    contenedor.insertAdjacentHTML('beforeend', siguientes.map(tarjetaHTML).join(''));
    actualizarInfo();
}

/* ------------------------------------------------------------
   Carga
   ------------------------------------------------------------ */

async function cargarHome() {
    const contenedor = document.getElementById('destinations-list');
    if (!contenedor) return;

    try {
        let datos;
        if (CONFIG.SHEETS_URL && CONFIG.SHEETS_URL.includes('/exec')) {
            try {
                const respuesta = await cargarDesdeSheets();

                if (respuesta.modo === 'script-catalogo' && Array.isArray(respuesta.promociones) && respuesta.promociones.length) {
                    agencias = respuesta.agencias || [];
                    datos = { modo: 'script-catalogo', viajes: prepararCatalogo(respuesta.promociones, agencias) };
                } else if (respuesta.modo === 'sheets' && Array.isArray(respuesta.viajes) && respuesta.viajes.length) {
                    datos = { modo: 'sheets', viajes: respuesta.viajes };
                } else {
                    console.warn('La fuente dinámica no devolvió promociones. Usando catálogo local.');
                }
            } catch (error) {
                console.warn('No se pudo leer la fuente dinámica; usando catálogo local:', error);
            }
        }

        if (!datos) {
            const locales = await cargarCatalogoLocal();
            agencias = locales.agencias || [];
            datos = { modo: 'local', viajes: prepararCatalogo(locales.promociones, agencias) };
        }

        const firma = JSON.stringify(datos.viajes);
        if (firma === ultimosDatosJSON && catalogo.length) return;

        ultimosDatosJSON = firma;
        catalogo = datos.viajes;
        renderizarPagina();
        const origen = datos.modo === 'local' ? 'data/promotions.json' : 'Google Apps Script';
        console.log(`✅ Home cargada desde ${origen} (${catalogo.length} promociones)`);

    } catch (error) {
        console.error('❌ Error al cargar la home:', error);
        if (!catalogo.length) {
            catalogo = [];
            renderizarPagina();
        }
    }
}

/* ------------------------------------------------------------
   Eventos
   ------------------------------------------------------------ */

function configurarEventos() {
    const botonMas = document.getElementById('btnVerMas');
    if (botonMas) botonMas.addEventListener('click', mostrarMas);

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    const contactForm = document.getElementById('contact-form');
    if (!contactForm) return;

    const submitButton = contactForm.querySelector('button[type="submit"]');
    const textoOriginal = submitButton ? submitButton.textContent : 'Enviar Consulta';

    contactForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Enviando...';
            submitButton.style.opacity = '0.7';
        }

        const formData = new FormData(contactForm);
        const data = {
            nombre: formData.get('name'),
            email: formData.get('email'),
            telefono: formData.get('phone'),
            destino: formData.get('destination'),
            mensaje: formData.get('message'),
            fecha: new Date().toLocaleString('es-AR')
        };

        try {
            const respuesta = await fetch(CONFIG.CONTACT_SCRIPT_URL || CONFIG.SHEETS_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
                mode: 'no-cors'
            });
            console.log('📨 Consulta enviada:', respuesta);
            alert('¡Gracias por tu consulta! Nos pondremos en contacto contigo pronto.');
            contactForm.reset();
        } catch (error) {
            console.error('❌ Error al enviar la consulta:', error);
            alert(`Hubo un error:\n\n${error.message}\n\nRevisa la consola para más detalles.`);
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = textoOriginal;
                submitButton.style.opacity = '1';
            }
        }
    });
}

configurarEventos();
cargarHome();
setInterval(cargarHome, CONFIG.INTERVALO_ACTUALIZACION);
