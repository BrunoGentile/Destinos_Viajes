/* ============================================================
   DESTINOS Y VIAJES - Carga de viajes desde Google Sheets
   ============================================================
   1. Desplegá el archivo google-apps-script.gs como Web App
      (ver INSTRUCCIONES.md).
   2. Pegá la URL que te da Google (termina en /exec) abajo
      en SCRIPT_URL.
   3. La página se actualizará sola cada INTERVALO_ACTUALIZACION
      milisegundos con los datos de tu planilla.
   ============================================================ 
   AKfycbwkj5Jy4ab-J_tpEdFJuMbxwi7SCdyOi2NUIGd-AOxexerPURVlFwIRvmjt_kV1fix8OQ*/

const CONFIG = {
    // URL para cargar destinos desde Google Sheets
    SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwYq8AP2a99FSn3VEFSTXpR5MuHJrRSjciIAZ5iJS7vdAY-rMKWAkFJmLlFN0P15pW3Dg/exec',

    // URL independiente para enviar consultas del formulario de contacto
    CONTACT_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbyHO5T8QSrCpE1XRdcoZ7ef1VLhoz6hug377tfi1yohgeSVQuUB_PyWkWJ5YtfES4LD/exec',

    // Cada cuánto se recargan los datos de la planilla (en milisegundos)
    // 60000 = 1 minuto | 300000 = 5 minutos
    INTERVALO_ACTUALIZACION: 60000,

    // Número de WhatsApp para las consultas (formato internacional sin +)
    WHATSAPP_NUMERO: '5491139020871'
};

// Datos de respaldo: se muestran solo si no se puede conectar al Sheet
const DESTINOS_RESPALDO = [
    { nombre: 'Bariloche', precio: '150000', descripcion: 'Paquetes completos con alojamiento, traslados y experiencias inolvidables.', imagen: '', url: '', badge: 'Paquetes' },
    { nombre: 'Cataratas del Iguazú', precio: '98500', descripcion: 'Paquetes completos con alojamiento, traslados y experiencias inolvidables.', imagen: '', url: '', badge: 'Paquetes' },
    { nombre: 'Ushuaia', precio: 'Consultar', descripcion: 'Paquetes completos con alojamiento, traslados y experiencias inolvidables.', imagen: '', url: '', badge: 'Paquetes' },
    { nombre: 'Florianópolis', precio: '210000', descripcion: 'Paquetes completos con alojamiento, traslados y experiencias inolvidables.', imagen: '', url: '', badge: 'Paquetes' }
];

let ultimosDatosJSON = ''; // Para re-renderizar solo cuando los datos cambian

/* ------------------------------------------------------------
   Utilidades
   ------------------------------------------------------------ */

// Evita que el contenido del Sheet rompa el HTML (seguridad)
function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

// Formatea el precio: número -> "Desde $150.000" | texto -> tal cual
function formatearPrecio(precio) {
    if (!precio) return 'Consultar';
    const numero = Number(String(precio).replace(/[^\d.,-]/g, '').replace(',', '.'));
    if (!isNaN(numero) && numero > 0) {
        return `Desde $${numero.toLocaleString('es-AR')}`;
    }
    return escaparHTML(precio);
}

function normalizarTexto(texto) {
    return texto == null ? '' : String(texto).trim();
}

function obtenerValor(row, claves) {
    if (!row || typeof row !== 'object') return '';

    const normalizarClave = (valor) => normalizarTexto(valor)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '');

    const mapaClaves = new Map();
    Object.keys(row).forEach(key => {
        mapaClaves.set(normalizarClave(key), row[key]);
    });

    for (const clave of claves) {
        const claveNormalizada = normalizarClave(clave);
        const valor = mapaClaves.get(claveNormalizada);
        if (valor !== null && valor !== undefined && normalizarTexto(valor) !== '') {
            return normalizarTexto(valor);
        }
    }

    for (const clave of claves) {
        const claveNormalizada = normalizarClave(clave);
        for (const [key, valor] of mapaClaves.entries()) {
            if (key.includes(claveNormalizada) || claveNormalizada.includes(key)) {
                if (valor !== null && valor !== undefined && normalizarTexto(valor) !== '') {
                    return normalizarTexto(valor);
                }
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
        precio: precio || '',
        descripcion: descripcion || `Paquetes completos para disfrutar de ${nombre || 'este destino'}`,
        imagen: imagen || '',
        url: url || '',
        badge: badge || 'Paquetes'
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
                    encabezados.forEach((encabezado, index) => {
                        objeto[encabezado] = fila[index];
                    });
                    return mapearViajeDesdeFila(objeto);
                })
                .filter(v => v.nombre && v.nombre !== 'Sin nombre');
        }

        return resultado.map(item => {
            if (item && typeof item === 'object' && !Array.isArray(item)) {
                return mapearViajeDesdeFila(item);
            }
            return { nombre: String(item), precio: '', descripcion: '', imagen: '', url: '', badge: 'Paquetes' };
        }).filter(v => v.nombre && v.nombre !== 'Sin nombre');
    }

    if (resultado && typeof resultado === 'object') {
        const claves = ['data', 'rows', 'values', 'destinos', 'viajes', 'result', 'items', 'records'];
        for (const clave of claves) {
            if (Array.isArray(resultado[clave])) {
                return normalizarViajes(resultado[clave]);
            }
        }

        if (resultado.status === 'success' || resultado.status === 'ok' || resultado.success === true) {
            const data = resultado.data || resultado.rows || resultado.values || resultado.destinos || resultado.viajes;
            if (Array.isArray(data)) {
                return normalizarViajes(data);
            }
        }

        const primerValor = Object.values(resultado).find(valor => Array.isArray(valor));
        if (primerValor) {
            return normalizarViajes(primerValor);
        }

        const item = mapearViajeDesdeFila(resultado);
        return item.nombre && item.nombre !== 'Sin nombre' ? [item] : [];
    }

    return [];
}

// Convierte links de Google Drive a URLs de imagen directas.
// ⚠️ El archivo de Drive debe estar compartido como "Cualquier persona
//    con el enlace" (Compartir > Acceso general), si no, no carga.
function convertirLinkDrive(url) {
    if (!url.includes('drive.google.com') && !url.includes('docs.google.com')) {
        return url;
    }
    // Formatos admitidos:
    //   https://drive.google.com/file/d/ID_DEL_ARCHIVO/view?usp=sharing
    //   https://drive.google.com/open?id=ID_DEL_ARCHIVO
    //   https://drive.google.com/uc?export=view&id=ID_DEL_ARCHIVO
    let id = null;
    const matchArchivo = url.match(/\/file\/d\/([\w-]+)/);
    const matchId = url.match(/[?&]id=([\w-]+)/);
    if (matchArchivo) id = matchArchivo[1];
    else if (matchId) id = matchId[1];
    // lh3.googleusercontent.com es el CDN de Google que sí permite <img>
    return id ? `https://lh3.googleusercontent.com/d/${id}` : url;
}

// Imagen genérica de respaldo para cuando no hay foto (o falla la carga)
function imagenRespaldo(nombre) {
    // Se eliminan las comillas simples para poder usarla dentro del onerror del <img>
    const seed = encodeURIComponent(nombre).replace(/'/g, '%27');
    return `https://picsum.photos/seed/${seed}/1200/800`;
}

// Imagen del viaje o una genérica si no hay
function obtenerImagen(viaje) {
    if (viaje.imagen && viaje.imagen.startsWith('http')) {
        return convertirLinkDrive(viaje.imagen.trim());
    }
    return imagenRespaldo(viaje.nombre);
}

// Link de la tarjeta: siempre WhatsApp con el destino elegido
function obtenerLink(viaje) {
    const rawDestino = viaje.nombre && String(viaje.nombre).trim() ? String(viaje.nombre).trim() : 'este destino';
    const destino = rawDestino.replace(/^\s*Hola.*info.*?\s*/i, '').trim();
    const mensaje = encodeURIComponent(`Hola quiero más info ${destino}`);
    return `https://wa.me/${CONFIG.WHATSAPP_NUMERO}?text=${mensaje}`;
}

/* ------------------------------------------------------------
   Renderizado de tarjetas
   ------------------------------------------------------------ */
function renderizarViajes(viajes) {
    const contenedor = document.getElementById('destinations-list');
    if (!contenedor) return;

    contenedor.innerHTML = viajes.map(viaje => {
        const nombre = escaparHTML(viaje.nombre);
        const descripcion = viaje.descripcion
            ? escaparHTML(viaje.descripcion)
            : `Paquetes completos para disfrutar de ${nombre} con alojamiento, traslados y experiencias inolvidables.`;
        const badge = escaparHTML(viaje.badge || 'Paquetes');

        return `
            <a class="destination-card" href="${obtenerLink(viaje)}" target="_blank" rel="noopener noreferrer">
                <img class="destination-img" src="${escaparHTML(obtenerImagen(viaje))}" alt="${nombre}" loading="lazy" onerror="this.onerror=null;this.src='${imagenRespaldo(viaje.nombre)}';">
                <div class="destination-info">
                    <span class="destination-badge">${badge}</span>
                    <h3>${nombre}</h3>
                    <p>${descripcion}</p>
                    <div class="price">${formatearPrecio(viaje.precio)}</div>
                </div>
            </a>
        `;
    }).join('');
}

/* ------------------------------------------------------------
   Carga de datos desde Google Sheets
   ------------------------------------------------------------ */
async function cargarViajes() {
    const contenedor = document.getElementById('destinations-list');
    if (!contenedor) return;

    // Si la URL no está configurada o es claramente un placeholder, mostrar respaldo con aviso
    if (!CONFIG.SCRIPT_URL || CONFIG.SCRIPT_URL.includes('PEGAR_AQUI') || !CONFIG.SCRIPT_URL.includes('/exec')) {
        console.warn('⚠️ Falta configurar SCRIPT_URL en index.js. Mostrando destinos de respaldo.');
        renderizarViajes(DESTINOS_RESPALDO);
        return;
    }

    try {
        // El parámetro t evita que el navegador guarde datos viejos en caché
        const respuesta = await fetch(`${CONFIG.SCRIPT_URL}?t=${Date.now()}`);
        const texto = await respuesta.text();
        console.log('Respuesta cruda del Google Sheet:', texto);

        let resultado;
        try {
            resultado = JSON.parse(texto);
        } catch (_) {
            resultado = { data: [] };
        }

        const viajes = normalizarViajes(resultado);
        if (!viajes.length) {
            throw new Error(resultado.mensaje || resultado.message || 'No se encontraron destinos en la respuesta del Google Sheet.');
        }

        // Solo re-renderizar si los datos cambiaron (evita parpadeos)
        const datosJSON = JSON.stringify(viajes);
        if (datosJSON !== ultimosDatosJSON) {
            ultimosDatosJSON = datosJSON;
            renderizarViajes(viajes);
            console.log(`✅ Destinos actualizados desde Google Sheets (${viajes.length} viajes) - ${new Date().toLocaleTimeString('es-AR')}`);
        }

    } catch (error) {
        console.error('❌ Error al cargar los viajes:', error);
        // Si es la primera carga y falla, mostrar datos de respaldo
        if (!ultimosDatosJSON) {
            renderizarViajes(DESTINOS_RESPALDO);
        }
    }
}

// Carga inicial + actualización automática periódica
cargarViajes();
setInterval(cargarViajes, CONFIG.INTERVALO_ACTUALIZACION);
/* ------------------------------------------------------------
   Navegación suave
   ------------------------------------------------------------ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

/* ------------------------------------------------------------
   Envío del formulario de contacto a Google Sheets
   ------------------------------------------------------------ */
const contactForm = document.getElementById('contact-form');

if (contactForm) {
    const submitButton = contactForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton ? submitButton.textContent : 'Enviar Consulta';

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

        console.log('📤 Enviando datos del formulario:', data);
        console.log('🌐 URL de la Web App:', CONFIG.CONTACT_SCRIPT_URL || CONFIG.SCRIPT_URL);

        try {
            const respuesta = await fetch(CONFIG.CONTACT_SCRIPT_URL || CONFIG.SCRIPT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data),
                mode: 'no-cors'
            });

            console.log('📨 Respuesta enviada (modo no-cors):', respuesta);

            // En modo no-cors no podemos leer la respuesta, así que asumimos éxito si no hay error
            alert('¡Gracias por tu consulta! Nos pondremos en contacto contigo pronto.');
            contactForm.reset();

        } catch (error) {
            console.error('❌ Error al enviar el formulario:', error.message);
            console.error('Detalles completos:', error);
            alert(`Hubo un error:\n\n${error.message}\n\nRevisa la consola para más detalles.`);
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
                submitButton.style.opacity = '1';
            }
        }
    });
}
