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

export function mesNombre(numero) {
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const n = Number(numero);
    if (n >= 1 && n <= 12) return meses[n - 1];
    return '';
}

export function urlWhatsApp(numero, datos) {
    const num = normalizarTexto(numero) || '5491139020871';
    const destino = datos.destino || datos.name || '';
    const mes = datos.departure_month && datos.departure_year ? `${mesNombre(datos.departure_month)} ${datos.departure_year}` : (datos.departure_date || datos.mes_salida || '');
    const agencia = datos.agency_name || datos.empresa || '';
    const paquete = datos.name || '';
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
