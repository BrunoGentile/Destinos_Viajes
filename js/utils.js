// Utilidades compartidas

export function escaparHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto == null ? '' : String(texto);
    return div.innerHTML;
}

export function normalizarTexto(texto) {
    return texto == null ? '' : String(texto).trim();
}

export function formatearPrecio(precio, moneda = 'ARS', base = 'por persona') {
    if (precio === null || precio === undefined || precio === '') {
        return 'Consultar';
    }
    const numero = Number(String(precio).replace(/[^\d.,-]/g, '').replace(',', '.'));
    if (!isNaN(numero) && numero > 0) {
        let simbolo = '$';
        const m = normalizarTexto(moneda).toUpperCase();
        if (m === 'USD') simbolo = 'US$';
        if (m === 'EUR') simbolo = '€';
        const textoPrecio = `${simbolo}${numero.toLocaleString('es-AR')}`;
        const b = normalizarTexto(base).toLowerCase();
        if (b && b !== 'por persona') {
            return `${textoPrecio} ${b}`;
        }
        return textoPrecio;
    }
    return escaparHTML(precio);
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ALIAS_MESES = {
    ene: 1, enero: 1, jan: 1, january: 1,
    feb: 2, febrero: 2, february: 2,
    mar: 3, marzo: 3, march: 3,
    abr: 4, abril: 4, apr: 4, april: 4,
    may: 5, mayo: 5,
    jun: 6, junio: 6, june: 6,
    jul: 7, julio: 7, july: 7,
    ago: 8, agosto: 8, aug: 8, august: 8,
    sep: 9, sept: 9, septiembre: 9, setiembre: 9, september: 9,
    oct: 10, octubre: 10, october: 10,
    nov: 11, noviembre: 11, november: 11,
    dic: 12, diciembre: 12, dec: 12, december: 12
};

function claveMes(texto) {
    return normalizarTexto(texto)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z]/g, '');
}

// Acepta número (1-12), nombre en español/inglés o fecha ISO.
export function numeroMes(valor) {
    if (valor === null || valor === undefined || valor === '') return 0;
    const texto = normalizarTexto(valor);
    if (/^\d{1,2}$/.test(texto)) {
        const n = Number(texto);
        return n >= 1 && n <= 12 ? n : 0;
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
        const n = Number(texto.slice(5, 7));
        return n >= 1 && n <= 12 ? n : 0;
    }
    return ALIAS_MESES[claveMes(texto)] || 0;
}

export function mesNombre(numero) {
    const n = numeroMes(numero);
    return n ? MESES[n - 1] : '';
}

// Cupo opcional. Si no hay dato, no mostramos nada (nunca inventamos disponibilidad).
export function formatearCupo(p) {
    if (!p) return '';
    const disponible = p.cupo_disponible ?? p.available_slots ?? null;
    if (disponible !== null && disponible !== undefined && disponible !== '') {
        const n = Number(disponible);
        if (!Number.isNaN(n)) {
            return n > 0 ? `🎟️ ${n} cupos disponibles` : '🎟️ Sin cupos disponibles';
        }
    }
    const total = p.cupo_total ?? p.capacity_total ?? null;
    if (total !== null && total !== undefined && total !== '') {
        return `🎟️ Cupo total: ${normalizarTexto(total)}`;
    }
    return '';
}

export function urlWhatsApp(numero, datos) {
    const num = normalizarTexto(numero) || '5491139020871';
    const destino = datos.destino || datos.destination || datos.name || '';
    const nombreMes = mesNombre(datos.departure_month);
    const mes = nombreMes
        ? `${nombreMes}${datos.departure_year ? ' ' + datos.departure_year : ''}`
        : (datos.departure_date || datos.mes_salida || '');
    const agencia = datos.agency_name || datos.empresa || '';
    const paquete = datos.paquete || datos.package_name || datos.name || '';
    const precio = datos.price !== undefined && datos.price !== '' ? `${formatearPrecio(datos.price, datos.currency, datos.price_basis)}` : 'Consultar';
    const monedaBase = datos.currency ? ` (${datos.currency}${datos.price_basis ? '/' + datos.price_basis : ''})` : '';
    const enlace = datos.source_url || datos.enlace_ficha || '';
    
    let mensaje = `Hola, Destinos y Viajes. Vi una promoción en su comparador y quisiera recibir más información.

Destino: ${destino}
Mes de salida: ${mes || 'Consultar'}
Agencia que publica la oferta: ${agencia || 'Consultar'}
Paquete: ${paquete || 'Consultar'}
Precio publicado: ${precio}${monedaBase}
Enlace de la promoción: ${enlace || 'No disponible'}

¿Podrían confirmarme el precio vigente, la disponibilidad y las condiciones de pago?`;
    return `https://wa.me/${num.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;
}
