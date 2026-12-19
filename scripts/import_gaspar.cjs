const fs = require('fs');
const path = require('path');

const AGENCY_ID = 'gaspar-diaz';
const BASE = 'https://gaspardiazturismo.com.ar/paquetes_view_new.php?wVarPaqueteID=';
const NOW = new Date().toISOString();

function decodeHtml(s) {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&aacute;/g, 'á').replace(/&eacute;/g, 'é').replace(/&iacute;/g, 'í')
    .replace(/&oacute;/g, 'ó').replace(/&uacute;/g, 'ú')
    .replace(/&Aacute;/g, 'Á').replace(/&Eacute;/g, 'É').replace(/&Iacute;/g, 'Í')
    .replace(/&Oacute;/g, 'Ó').replace(/&Uacute;/g, 'Ú')
    .replace(/&ntilde;/g, 'ñ').replace(/&Ntilde;/g, 'Ñ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parsePrice(text) {
  const m = text.match(/\b(ARS|USD)\s*([0-9][0-9.]*)/i);
  if (!m) return { price: null, currency: null };
  const currency = m[1].toUpperCase();
  const raw = m[2].trim();
  // normalize: "398.000" -> 398000, "1.498" -> 1498? ambiguous.
  // On this site Argentine format uses dot as thousands: 398.000, 1.498.000
  // Also "690" (no thousands) means 690 USD.
  let num;
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) {
    num = Number(raw.replace(/\./g, ''));
  } else if (/^\d+$/.test(raw)) {
    num = Number(raw);
  } else {
    num = Number(raw.replace(/\./g, '').replace(',', '.'));
  }
  if (!Number.isFinite(num) || num <= 0) return { price: null, currency: null };
  return { price: num, currency };
}

function parseDuration(text) {
  const t = decodeHtml(text);
  const days = t.match(/(\d+)\s*d[ií]as?/i);
  const nights = t.match(/(\d+)\s*noches?/i);
  return {
    duration_days: days ? Number(days[1]) : null,
    duration_nights: nights ? Number(nights[1]) : null
  };
}

function extractDates(text) {
  const t = decodeHtml(text);
  // matches dd/mm, dd/mm/yyyy, dd-mm-yy etc.
  const matches = t.match(/\b\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?\b/g) || [];
  return [...new Set(matches)].slice(0, 20);
}

function guessDeparture(dates) {
  // pick first future-ish parseable date
  for (const d of dates) {
    const m = d.match(/^(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?$/);
    if (!m) continue;
    let day = Number(m[1]); let month = Number(m[2]); let year = m[3] ? Number(m[3]) : null;
    if (year !== null && year < 100) year += 2000;
    if (!year) {
      // heuristic: if month >=1 <=12, assume 2026 or 2027 based on month
      year = month >= 1 ? 2026 : 2026;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) continue;
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { departure_date: iso, departure_month: month, departure_year: year };
  }
  if (dates.length) {
    // try month/year from first
    const m = dates[0].match(/^(\d{1,2})[\/\-](\d{1,2})/);
    if (m) return { departure_date: '', departure_month: Number(m[2]), departure_year: null };
  }
  return { departure_date: '', departure_month: null, departure_year: null };
}

function destinationFromTitle(title) {
  let t = decodeHtml(title);
  t = t.replace(/\s+/g, ' ').trim();
  // remove common suffixes
  t = t.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  // if contains "SALIDA" or dates, cut
  t = t.split(/SALIDA|SALIDAS|DESDE EL INTERIOR/i)[0].trim();
  // map some known labels
  if (/camboriu/i.test(t)) return 'Camboriú';
  if (/cataratas/i.test(t)) return 'Cataratas del Iguazú';
  if (/bariloche|tulipanes/i.test(t)) return 'Bariloche';
  if (/termas.*rio hondo|trh/i.test(t)) return 'Termas de Río Hondo';
  if (/la falda/i.test(t)) return 'La Falda';
  if (/san javier|yacanto/i.test(t)) return 'San Javier / Yacanto';
  if (/merlo/i.test(t)) return 'Merlo, San Luis';
  if (/federaci/i.test(t)) return 'Federación';
  if (/valle hermoso/i.test(t)) return 'Valle Hermoso';
  if (/san rafael/i.test(t)) return 'San Rafael';
  if (/carlos paz|v\.? ?c\.? ?paz/i.test(t)) return 'Villa Carlos Paz';
  if (/florian/i.test(t)) return 'Florianópolis';
  if (/montevideo/i.test(t)) return 'Montevideo';
  if (/salta/i.test(t)) return 'Salta';
  if (/patag/i.test(t)) return 'Patagonia';
  if (/norte/i.test(t)) return 'Norte Argentino';
  if (/catamarca|rioja/i.test(t)) return 'Catamarca y La Rioja';
  if (/ushuaia|calafate|madryn/i.test(t)) return 'Patagonia';
  if (/canela|torres/i.test(t)) return 'Canela y Torres';
  if (/bayahibe|caribe/i.test(t)) return 'Bayahibe';
  if (/cayo largo/i.test(t)) return 'Cayo Largo';
  if (/sierra de la ventana/i.test(t)) return 'Sierra de la Ventana';
  if (/puerto varas|san m/i.test(t)) return 'Puerto Varas / San Martín de los Andes';
  if (/mar del plata/i.test(t)) return 'Mar del Plata';
  if (/mendoza/i.test(t)) return 'Mendoza';
  if (/copahue/i.test(t)) return 'Termas de Copahue';
  if (/abuelazo/i.test(t)) return 'Mundial 2026 (Abuelazo)';
  return t || 'Consultar';
}

function transportFromText(text) {
  const t = decodeHtml(text).toLowerCase();
  if (/aéreo|aereo|avion|vuelo|jet/.test(t)) return 'Aéreo';
  if (/bus|coche|micro|semi cama|cama/.test(t)) return 'Bus';
  return 'Bus'; // Gaspar Diaz is mainly bus operator; default when unclear but page usually bus
}

function esc(v) {
  if (v === null || v === undefined) return '';
  const s = String(v).replace(/"/g, '""').replace(/\r?\n/g, ' ');
  return /[",\n]/.test(s) ? `"${s}"` : s;
}

async function fetchPage(id) {
  const url = BASE + id;
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; DestinosyViajes-catalog-check)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${id}`);
  return await r.text();
}

function extractPromotion(id, html) {
  const h2m = html.match(/class="title_event_big h2"[^>]*>([\s\S]*?)<\/div>/i);
  const title = h2m ? decodeHtml(h2m[1]) : '';
  if (!title) return null;

  const priceM = html.match(/class="Price-paquete"[^>]*>\s*(ARS|USD)\s*([0-9.]+)/i);
  const { price, currency } = priceM ? parsePrice(priceM[0]) : { price: null, currency: null };
  const durM = html.match(/Duraci[^<]*<\/strong>\s*([^<]+)/i);
  const dur = durM ? parseDuration(durM[1]) : { duration_days: null, duration_nights: null };

  // salidas from visible text
  const salidaM = html.match(/SALIDAS?\s*[:\-]?\s*([^<\n]+)/i);
  const salidaText = salidaM ? decodeHtml(salidaM[1]) : '';
  const dates = extractDates(salidaText || html.slice(0, 5000));
  const dep = guessDeparture(dates);

  // image
  const imgM = html.match(/https:\/\/cloud\.officetur\.com\/clientes\/gaspardiaz\/images\/paquetes\/[^"'\s>]+/i);
  const image = imgM ? imgM[0] : '';

  // includes/services (rough)
  let includes = '';
  const incM = html.match(/Incluye<\/div>([\s\S]*?)(?:<div class="title_event_big h5"|<div class="col-lg-6|<form|<script)/i);
  if (incM) {
    includes = decodeHtml(incM[1]).replace(/Duración.*?(ARS|USD)\s*[0-9.]+\s*/i, '').replace(/Precios por Pasajero.*$/i, '').trim().slice(0, 500);
  }

  const destination = destinationFromTitle(title);
  const transport = /jet|avion|a[eé]reo|vuelo/i.test(title + ' ' + includes) ? 'Aéreo'
    : /bus|coche|micro|semi cama|cama/i.test(title + ' ' + includes + ' ' + html.slice(0,3000)) ? 'Bus'
    : '';

  return {
    id: `gaspar-${id}`,
    agency_id: AGENCY_ID,
    name: title,
    destination,
    region: '',
    country: /brasil|camboriu|florian|canela|torres/i.test(destination + ' ' + title) ? 'Brasil'
      : /uruguay|montevideo/i.test(destination + ' ' + title) ? 'Uruguay'
      : /chile|varas/i.test(destination + ' ' + title) ? 'Chile'
      : /caribe|bayahibe|cayo|punta cana/i.test(destination + ' ' + title) ? 'Caribe'
      : 'Argentina',
    departure_month: dep.departure_month,
    departure_year: dep.departure_year,
    departure_date: dep.departure_date,
    duration_days: dur.duration_days,
    duration_nights: dur.duration_nights,
    transport,
    price,
    currency: currency || (price !== null ? 'ARS' : null),
    price_basis: price !== null ? 'por persona' : null,
    taxes_fees_note: 'Consultar impuestos, gastos administrativos y cargos vigentes con la agencia.',
    hotel: '',
    meals: '',
    accommodation_type: '',
    departure_place: '',
    financing: '',
    availability: salidaText ? `Salidas: ${salidaText}` : 'Consultar fechas y disponibilidad con la agencia',
    description: '',
    itinerary: '',
    services_included: includes,
    services_not_included: '',
    cancellation_conditions: 'Consultar con la agencia',
    image,
    images: image ? [image] : [],
    source_url: `https://gaspardiazturismo.com.ar/paquetes_view_new.php?wVarPaqueteID=${id}`,
    status: 'active',
    featured: false,
    discount_verified: false,
    last_verified_at: NOW,
    created_at: NOW,
    updated_at: NOW,
    verified: true
  };
}

async function main() {
  // discover IDs from homepage + probe
  const home = await (await fetch('https://gaspardiazturismo.com.ar/index.php', { headers: { 'user-agent': 'Mozilla/5.0' } })).text();
  const homeIds = [...home.matchAll(/paquetes_view_new\.php\?wVarPaqueteID=(\d+)/g)].map(m => Number(m[1]));
  const ids = [...new Set(homeIds)].sort((a,b)=>a-b);
  console.log('IDs from homepage:', ids.length, ids.join(','));

  // also probe known range to be comprehensive (site has no sitemap)
  const probeIds = [];
  for (let id = 100; id <= 220; id++) {
    if (!ids.includes(id)) probeIds.push(id);
  }
  // quick probe
  for (const id of probeIds) {
    try {
      const r = await fetch(BASE + id, { headers: { 'user-agent': 'Mozilla/5.0' } });
      const t = await r.text();
      if (/class="title_event_big h2"/i.test(t)) { ids.push(id); console.log('EXTRA', id); }
    } catch {}
  }
  ids.sort((a,b)=>a-b);
  console.log('TOTAL IDS:', ids.length);

  const promos = [];
  for (const id of ids) {
    try {
      const html = await fetchPage(id);
      const p = extractPromotion(id, html);
      if (p) { promos.push(p); console.log('OK', id, '|', p.destination, '|', p.price, p.currency, '|', p.departure_date || p.departure_month); }
      else console.log('SKIP', id);
    } catch (e) {
      console.log('ERR', id, e.message);
    }
  }

  // merge
  const promotionsPath = path.join(__dirname, '..', 'data', 'promotions.json');
  const agenciesPath = path.join(__dirname, '..', 'data', 'agencies.json');
  const promotions = JSON.parse(fs.readFileSync(promotionsPath, 'utf8'));
  const agencies = JSON.parse(fs.readFileSync(agenciesPath, 'utf8'));

  if (!agencies.find(a => a.id === AGENCY_ID)) {
    agencies.push({ id: AGENCY_ID, name: 'Gaspar Diaz Turismo', website: 'https://gaspardiazturismo.com.ar/', logo: '', description: 'Agencia de viajes y turismo', active: true });
    fs.writeFileSync(agenciesPath, JSON.stringify(agencies, null, 2) + '\n', 'utf8');
    console.log('Agencia agregada');
  }

  const byId = new Map(promotions.map((p,i)=>[p.id,i]));
  let added=0, updated=0;
  for (const p of promos) {
    if (byId.has(p.id)) { promotions[byId.get(p.id)] = { ...promotions[byId.get(p.id)], ...p, created_at: promotions[byId.get(p.id)].created_at || p.created_at }; updated++; }
    else { promotions.push(p); byId.set(p.id, promotions.length-1); added++; }
  }
  fs.writeFileSync(promotionsPath, JSON.stringify(promotions, null, 2) + '\n', 'utf8');

  // regenerate CSVs
  const promoCols = ['id','agency_id','name','destination','region','country','departure_month','departure_year','departure_date','duration_days','duration_nights','transport','price','currency','price_basis','taxes_fees_note','hotel','meals','accommodation_type','departure_place','financing','availability','description','services_included','services_not_included','cancellation_conditions','image','source_url','status','featured','discount_verified','last_verified_at','created_at','updated_at','verified'];
  const agencyCols = ['id','name','website','logo','description','active'];
  const promoLines = [promoCols.join(',')];
  for (const p of promotions) promoLines.push(promoCols.map(c => esc(p[c])).join(','));
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'promotions.csv'), promoLines.join('\n'), 'utf8');
  const agencyLines = [agencyCols.join(',')];
  for (const a of agencies) agencyLines.push(agencyCols.map(c => esc(a[c])).join(','));
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'agencies.csv'), agencyLines.join('\n'), 'utf8');

  console.log(`DONE added=${added} updated=${updated} total=${promotions.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
