/*
 * Merge de ofertas públicas de Oeste Viajes publicadas en:
 * https://www.oesteviajes.com/verano-en-bus
 *
 * Fuente verificada: tabla pública con destino, duración, hotel y precio.
 * La página aclara: "Tarifas por persona (adultos y niños a partir de 3 años)"
 * y "Gastos administrativos: $20.000 por persona (se abonan al subir al bus)".
 *
 * No se usan los endpoints Apps Script no documentados del sitio.
 * No se inventan fechas de salida: la tabla no las publica.
 */

const fs = require('fs');
const path = require('path');

const archivo = path.join(__dirname, '..', 'data', 'promotions.json');
const ahora = new Date().toISOString();
const sourceUrl = 'https://www.oesteviajes.com/verano-en-bus';
const notaPrecios = 'Tarifas por persona (adultos y niños desde 3 años). Gastos administrativos: $20.000 por persona, se abonan al subir al bus.';

const ofertas = [
  { id: 'oeste-san-carlos-de-bariloche-0', destino: 'San Carlos de Bariloche', dias: 7, noches: 4, hotel: 'Meridien Suite', precio: 399999, transporte: 'Bus semicama', slug: 'bariloche-meridien-suite' },
  { id: 'oeste-mendoza-5', destino: 'Mendoza', dias: 6, noches: 3, hotel: 'Gran Vendimia', precio: 350000, transporte: 'Bus', slug: 'mendoza-gran-vendimia' },
  { id: 'oeste-villa-carlos-paz-1', destino: 'Villa Carlos Paz', dias: 5, noches: 3, hotel: 'Auditorium', precio: 310000, transporte: 'Bus', slug: 'carlospaz-auditorium' },
  { id: 'oeste-la-falda-2', destino: 'La Falda', dias: 5, noches: 3, hotel: 'Ollantay', precio: 280000, transporte: 'Bus', slug: 'lafalda-ollantay' },
  { id: 'oeste-verano-mardelplata-vaness', destino: 'Mar del Plata', dias: 4, noches: 3, hotel: 'Vaness', precio: 270000, transporte: 'Bus', slug: 'mardelplata-vaness' },
  { id: 'oeste-verano-sanbernardo-drumond', destino: 'San Bernardo', dias: 4, noches: 3, hotel: 'Drumond', precio: 240000, transporte: 'Bus', slug: 'sanbernardo-drumond' },
  { id: 'oeste-merlo-san-luis-3', destino: 'Merlo, San Luis', dias: 5, noches: 3, hotel: 'Grupo Clima', precio: 299999, transporte: 'Bus', slug: 'merlo-grupo-clima' },
  { id: 'oeste-san-rafael-4', destino: 'San Rafael', dias: 6, noches: 3, hotel: 'Puesta del Sol', precio: 350000, transporte: 'Bus', slug: 'sanrafael-puestadelsol' },
  { id: 'oeste-verano-carlospaz-atenas', destino: 'Villa Carlos Paz', dias: null, noches: null, hotel: 'Atenas', precio: 240000, transporte: 'Bus', slug: 'carlospaz-atenas' },
  { id: 'oeste-verano-mardelplata-novator', destino: 'Mar del Plata', dias: null, noches: null, hotel: 'Novator', precio: 285000, transporte: 'Bus', slug: 'mardelplata-novator' },
  { id: 'oeste-verano-villagesell-panorama', destino: 'Villa Gesell', dias: null, noches: null, hotel: 'Panorama', precio: 240000, transporte: 'Bus', slug: 'villagesell-panorama' },
  { id: 'oeste-verano-sanclemente-arcoiris', destino: 'San Clemente', dias: null, noches: null, hotel: 'Arco Iris', precio: 240000, transporte: 'Bus', slug: 'sanclemente-arcoiris' }
];

function duracion(dias, noches) {
  if (dias && noches) return `${dias} días / ${noches} noches`;
  if (dias) return `${dias} días`;
  if (noches) return `${noches} noches`;
  return '';
}

function aplicarOferta(promo, oferta) {
  const sufijo = duracion(oferta.dias, oferta.noches);
  promo.name = `${oferta.destino}${sufijo ? ' - ' + sufijo : ''} (${oferta.hotel})`;
  promo.destination = oferta.destino;
  promo.country = 'Argentina';
  promo.departure_month = null;
  promo.departure_year = null;
  promo.departure_date = '';
  promo.duration_days = oferta.dias;
  promo.duration_nights = oferta.noches;
  promo.transport = oferta.transporte;
  promo.price = oferta.precio;
  promo.currency = 'ARS';
  promo.price_basis = 'por persona';
  promo.taxes_fees_note = notaPrecios;
  promo.hotel = oferta.hotel;
  promo.meals = promo.meals || '';
  promo.accommodation_type = 'Hotel';
  promo.availability = promo.availability || 'Consultar fechas y disponibilidad con la agencia';
  promo.description = 'Oferta publicada en Verano en bus de Oeste Viajes. Confirmar salida y condiciones antes de reservar.';
  promo.services_not_included = promo.services_not_included || '';
  promo.cancellation_conditions = promo.cancellation_conditions || 'Consultar con la agencia';
  promo.image = promo.image || '';
  promo.images = promo.images || [];
  promo.source_url = sourceUrl;
  promo.status = 'active';
  promo.verified = true;
  promo.last_verified_at = ahora;
  promo.updated_at = ahora;
  promo.created_at = promo.created_at || ahora;
  return promo;
}

function nuevaPromocion(oferta) {
  return aplicarOferta({
    id: oferta.id,
    agency_id: 'oeste-viajes',
    region: '',
    financing: '',
    departure_place: '',
    itinerary: '',
    services_included: '',
    featured: false,
    discount_verified: false
  }, oferta);
}

const promociones = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const indice = new Map(promociones.map((p, i) => [p.id, i]));
let actualizadas = 0;
let agregadas = 0;

for (const oferta of ofertas) {
  if (indice.has(oferta.id)) {
    promociones[indice.get(oferta.id)] = aplicarOferta(promociones[indice.get(oferta.id)], oferta);
    actualizadas += 1;
  } else {
    promociones.push(nuevaPromocion(oferta));
    indice.set(oferta.id, promociones.length - 1);
    agregadas += 1;
  }
}

fs.writeFileSync(archivo, JSON.stringify(promociones, null, 2) + '\n', 'utf8');
console.log(`Oeste Viajes: ${actualizadas} ofertas actualizadas, ${agregadas} nuevas. Total: ${promociones.length}`);
