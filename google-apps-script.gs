/**
 * ============================================================
 *  DESTINOS Y VIAJES - Google Apps Script (Web App)
 * ============================================================
 *  Este script lee tu Google Sheet y devuelve el catálogo en
 *  formato JSON para que la web (home, catálogo, detalle y
 *  comparador) se actualice de forma dinámica.
 *
 *  INSTALACIÓN RÁPIDA:
 *  1. Abrí tu planilla de Google Sheets.
 *  2. Extensiones > Apps Script.
 *  3. Pegá TODO este código y guardá.
 *  4. Implementar > Nueva implementación > Aplicación web:
 *       - Ejecutar como: Yo
 *       - Quién tiene acceso: Cualquier persona
 *  5. Copiá la URL /exec y pegala en js/config.js (SCRIPT_URL).
 *
 *  HOJAS RECOMENDADAS:
 *  - Promotions: catálogo completo (una fila por promoción)
 *  - Agencies: agencias
 *  - Consultas: la crea el script automáticamente para el formulario
 *
 *  ENCABEZADOS SUGERIDOS (Promotions):
 *  id | agency_id | name | destination | departure_month | departure_year |
 *  departure_date | duration_days | duration_nights | transport | price |
 *  currency | price_basis | hotel | availability | source_url | status |
 *  last_verified_at | image | description
 *
 *  Notas:
 *  - Si dejás SPREADSHEET_ID vacío, el script usa la planilla donde está instalado.
 *  - Para cargar muchas promociones, pegá filas desde Excel/CSV.
 *  - Campos vacíos se devuelven como "" o null según corresponda.
 * ============================================================
 */

// OPCIONAL: ID real de la planilla (el texto entre /d/ y /edit).
// Recomendado: dejar vacío si el script está instalado dentro de esa misma planilla.
const SPREADSHEET_ID = '';

const HOJA_PROMOCIONES = 'Promotions';
const HOJA_PROMOCIONES_ALT = 'Viajes';
const HOJA_AGENCIAS = 'Agencies';
const NOMBRE_HOJA_CONTACTO = 'Consultas';

function obtenerLibro() {
  const id = String(SPREADSHEET_ID || '').trim();
  if (id && !id.includes('PEGAR') && !id.includes('http') && id.length > 10) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (e) {
      // si falla, intentar con la planilla activa
    }
  }

  const activo = SpreadsheetApp.getActiveSpreadsheet();
  if (activo) return activo;

  throw new Error(
    'No se pudo abrir la planilla. Vinculá el script desde Extensiones > Apps Script dentro de tu Google Sheet, o configurá SPREADSHEET_ID con el ID real (texto entre /d/ y /edit).'
  );
}

function normalizarEncabezado(valor) {
  return String(valor || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function leerHojaComoObjetos(hoja) {
  const valores = hoja.getDataRange().getValues();
  if (!valores || valores.length < 2) return [];

  const encabezados = valores[0].map(normalizarEncabezado);
  const filas = [];

  for (let i = 1; i < valores.length; i++) {
    const fila = valores[i];
    const obj = {};
    let tieneDatos = false;

    encabezados.forEach((encabezado, indice) => {
      if (!encabezado) return;
      const valor = fila[indice];
      obj[encabezado] = valor;
      if (valor !== '' && valor !== null && valor !== undefined) tieneDatos = true;
    });

    if (tieneDatos) filas.push(obj);
  }

  return filas;
}

function texto(valor) {
  if (valor === null || valor === undefined) return '';
  return String(valor).trim();
}

function numeroONull(valor) {
  const t = texto(valor);
  if (!t) return null;
  const n = Number(String(t).replace(/[^\d.,-]/g, '').replace(',', '.'));
  return isNaN(n) ? null : n;
}

function enteroONull(valor) {
  const n = numeroONull(valor);
  return n === null ? null : Math.trunc(n);
}

function booleano(valor, porDefecto) {
  const t = texto(valor).toLowerCase();
  if (!t) return porDefecto;
  if (['true', 'si', 'sí', '1', 'yes', 'activo'].indexOf(t) !== -1) return true;
  if (['false', 'no', '0', 'inactivo'].indexOf(t) !== -1) return false;
  return porDefecto;
}

function normalizarAgencia(row) {
  const id = texto(row.id || row.agency_id || row.slug);
  const name = texto(row.name || row.nombre || row.agencia);
  if (!id && !name) return null;
  const finalId = id || name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    id: finalId,
    name: name || finalId,
    website: texto(row.website || row.web || row.url),
    logo: texto(row.logo),
    description: texto(row.description || row.descripcion),
    active: booleano(row.active !== undefined ? row.active : row.activo, true)
  };
}

function normalizarPromocion(row) {
  const name = texto(row.name || row.nombre || row.titulo || row.paquete);
  const destination = texto(row.destination || row.destino);
  if (!name && !destination) return null;

  const id = texto(row.id) || ('sheet-' + Utilities.getUuid().slice(0, 8));
  const agencyId = texto(row.agency_id || row.agencia_id || row.agencia || row.agency);
  const price = numeroONull(row.price !== undefined ? row.price : row.precio);
  const currency = texto(row.currency || row.moneda) || (price === null ? '' : 'ARS');
  const priceBasis = texto(row.price_basis || row.base_precio || row.base) || (price === null ? '' : 'por persona');
  const statusRaw = texto(row.status || row.estado).toLowerCase();
  const status = statusRaw || (texto(row.activo).toUpperCase() === 'NO' ? 'paused' : 'active');

  const departureMonth = row.departure_month !== undefined && row.departure_month !== '' ? row.departure_month : (row.mes_salida !== undefined ? row.mes_salida : row.mes);
  const departureYear = enteroONull(row.departure_year !== undefined ? row.departure_year : (row.ano_salida !== undefined ? row.ano_salida : row.ano));

  return {
    id: id,
    agency_id: agencyId,
    name: name || destination,
    destination: destination || name,
    region: texto(row.region),
    country: texto(row.country || row.pais) || 'Argentina',
    departure_month: departureMonth === '' || departureMonth === null || departureMonth === undefined ? '' : (isNaN(Number(departureMonth)) ? texto(departureMonth) : Number(departureMonth)),
    departure_year: departureYear,
    departure_date: texto(row.departure_date || row.fecha_salida || row.fecha),
    duration_days: enteroONull(row.duration_days || row.dias),
    duration_nights: enteroONull(row.duration_nights || row.noches),
    transport: texto(row.transport || row.transporte),
    price: price,
    currency: currency || null,
    price_basis: priceBasis || null,
    taxes_fees_note: texto(row.taxes_fees_note || row.impuestos || row.tasas),
    hotel: texto(row.hotel),
    meals: texto(row.meals || row.regimen || row.comidas),
    financing: texto(row.financing || row.financiacion),
    accommodation_type: texto(row.accommodation_type || row.tipo_alojamiento),
    departure_place: texto(row.departure_place || row.lugar_salida || row.sale_desde),
    description: texto(row.description || row.descripcion),
    itinerary: texto(row.itinerary || row.itinerario),
    services_included: texto(row.services_included || row.incluye || row.servicios_incluidos),
    services_not_included: texto(row.services_not_included || row.no_incluye || row.servicios_no_incluidos),
    cancellation_conditions: texto(row.cancellation_conditions || row.cancelacion),
    availability: texto(row.availability || row.disponibilidad || row.cupos),
    images: [],
    image: texto(row.image || row.imagen || row.foto),
    source_url: texto(row.source_url || row.url || row.link || row.fuente),
    status: status,
    featured: booleano(row.featured || row.destacado, false),
    discount_verified: booleano(row.discount_verified, false),
    last_verified_at: texto(row.last_verified_at || row.verificado_at || row.actualizado || row.fecha_verificacion),
    created_at: texto(row.created_at),
    updated_at: texto(row.updated_at),
    verified: booleano(row.verified || row.verificado, true)
  };
}

function obtenerHoja(libro, nombres) {
  for (let i = 0; i < nombres.length; i++) {
    const hoja = libro.getSheetByName(nombres[i]);
    if (hoja) return { hoja: hoja, nombre: nombres[i] };
  }
  return null;
}

function respuestaJSON(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const libro = obtenerLibro();
    const params = (e && e.parameter) || {};
    const action = texto(params.action || 'catalog').toLowerCase();

    if (action === 'health') {
      return respuestaJSON({ status: 'success', ok: true, spreadsheet: libro.getName() });
    }

    const hojaPromos = obtenerHoja(libro, [HOJA_PROMOCIONES, HOJA_PROMOCIONES_ALT]);
    const hojaAgencias = obtenerHoja(libro, [HOJA_AGENCIAS, 'Agencias']);

    const promotions = hojaPromos
      ? leerHojaComoObjetos(hojaPromos.hoja).map(normalizarPromocion).filter(Boolean)
      : [];
    const agencies = hojaAgencias
      ? leerHojaComoObjetos(hojaAgencias.hoja).map(normalizarAgencia).filter(Boolean)
      : [];

    // Compatibilidad con la home vieja: "data" simple.
    const data = promotions.map(function (p) {
      return {
        nombre: p.destination || p.name,
        precio: p.price === null ? '' : String(p.price),
        descripcion: p.description || '',
        imagen: p.image || '',
        url: p.source_url || '',
        badge: p.agency_id || 'Paquetes',
        activo: p.status === 'active' ? 'SI' : 'NO'
      };
    });

    return respuestaJSON({
      status: 'success',
      action: action,
      promotions: promotions,
      agencies: agencies,
      data: data,
      meta: {
        spreadsheet: libro.getName(),
        promotionsSheet: hojaPromos ? hojaPromos.nombre : null,
        agenciesSheet: hojaAgencias ? hojaAgencias.nombre : null,
        promotionsCount: promotions.length,
        agenciesCount: agencies.length
      }
    });
  } catch (error) {
    return respuestaJSON({ status: 'error', mensaje: String(error && error.message ? error.message : error) });
  }
}

function doPost(e) {
  try {
    const datos = e && e.parameter ? e.parameter : {};
    let cuerpo = {};
    try {
      cuerpo = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    } catch (err) {
      cuerpo = {};
    }

    const nombre = cuerpo.nombre || datos.nombre || '';
    const email = cuerpo.email || datos.email || '';
    const telefono = cuerpo.telefono || datos.telefono || '';
    const destino = cuerpo.destino || datos.destino || '';
    const mensaje = cuerpo.mensaje || datos.mensaje || '';
    const fecha = cuerpo.fecha || datos.fecha || new Date().toLocaleString('es-AR');

    const libro = obtenerLibro();
    let hoja = libro.getSheetByName(NOMBRE_HOJA_CONTACTO);

    if (!hoja) {
      hoja = libro.insertSheet(NOMBRE_HOJA_CONTACTO);
      hoja.appendRow(['nombre completo', 'email', 'telefono', 'destino de interes', 'mensaje', 'fecha']);
    }

    hoja.appendRow([nombre, email, telefono, destino, mensaje, fecha]);
    return respuestaJSON({ status: 'success' });
  } catch (error) {
    return respuestaJSON({ status: 'error', mensaje: String(error && error.message ? error.message : error) });
  }
}
