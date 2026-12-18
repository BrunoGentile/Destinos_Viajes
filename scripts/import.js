import fs from 'fs/promises';
import path from 'path';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const AGENCIES_PATH = path.join(ROOT, 'data', 'agencies.json');
const PROMOTIONS_PATH = path.join(ROOT, 'data', 'promotions.json');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function slugify(s) {
  return (s || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 60);
}

function cleanText(s) {
  if (!s) return '';
  return s
    .replace(/\s+/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseNumber(s) {
  if (!s) return null;
  const m = s.replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(m);
  return isNaN(n) ? null : n;
}

function detectCurrency(s) {
  const t = (s || '').toUpperCase();
  if (t.includes('USD') || t.includes('U$S') || t.includes('US$')) return 'USD';
  if (t.includes('EUR') || t.includes('€')) return 'EUR';
  return 'ARS';
}

function detectTransport(s) {
  const t = (s || '').toLowerCase();
  if (t.includes('avion') || t.includes('aéreo') || t.includes('aereo') || t.includes('vuelo')) return 'avion';
  if (t.includes('crucero')) return 'crucero';
  if (t.includes('bus') || t.includes('colectivo') || t.includes('omnibus') || t.includes('micro')) return 'bus';
  return 'otro';
}

function extractImage($, el) {
  let src = $(el).attr('data-src') || $(el).attr('data-lazy') || $(el).attr('srcset') || $(el).attr('src') || $(el).attr('data-original');
  if (src && src.includes(',')) {
    src = src.split(',')[0].trim().split(' ')[0];
  }
  if (!src) return '';
  if (src.startsWith('//')) src = 'https:' + src;
  if (src.startsWith('/')) {
    return src;
  }
  return src;
}

function absolutize(url, base) {
  if (!url) return '';
  try {
    if (url.startsWith('http')) return url;
    if (url.startsWith('//')) return 'https:' + url;
    if (url.startsWith('/')) return new URL(url, base).href;
    return new URL(url, base).href;
  } catch {
    return url;
  }
}

function monthsMap() {
  return [
    ['enero', 1],
    ['febrero', 2],
    ['marzo', 3],
    ['abril', 4],
    ['mayo', 5],
    ['junio', 6],
    ['julio', 7],
    ['agosto', 8],
    ['septiembre', 9],
    ['setiembre', 9],
    ['octubre', 10],
    ['noviembre', 11],
    ['diciembre', 12],
  ];
}

function extractMonthYear(text) {
  if (!text) return { month: null, year: null, dateStr: '' };
  const t = text.toLowerCase();
  const yearMatch = t.match(/(20\d{2})/);
  const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
  let month = null;
  for (const [name, m] of monthsMap()) {
    if (t.includes(name)) {
      month = m;
      break;
    }
  }
  if (month === null) {
    const m2 = t.match(/\b(0?[1-9]|1[0-2])\s*[-/]\s*(20\d{2})/);
    if (m2) month = Number(m2[1]);
  }
  return { month, year, dateStr: cleanText(text) };
}

function extractDaysNights(text) {
  if (!text) return { days: null, nights: null };
  const t = text.toLowerCase();
  let days = null, nights = null;
  const d1 = t.match(/(\d+)\s*(d[ií]as?|dias?)/);
  if (d1) days = Number(d1[1]);
  const n1 = t.match(/(\d+)\s*(noches?)/);
  if (n1) nights = Number(n1[1]);
  if (days !== null && nights === null) nights = Math.max(0, days - 1);
  if (nights !== null && days === null) days = nights + 1;
  return { days, nights };
}

function makeId(agencyId, sourceUrl, name) {
  const base = sourceUrl || (agencyId + '-' + (name || ''));
  return 'imp_' + agencyId + '_' + slugify(base).substring(0, 80);
}

async function fetchHTML(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8',
    },
    timeout: 30000,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return await res.text();
}

function mergePromos(existing, imported) {
  const bySource = new Map();
  (existing || []).forEach(p => {
    if (p.source_url) bySource.set(p.source_url, p);
    else if (p.id) bySource.set(p.id, p);
  });
  const seen = new Set();
  const merged = [];
  for (const imp of imported) {
    const key = imp.source_url || imp.id;
    if (key && bySource.has(key)) {
      const old = bySource.get(key);
      merged.push({
        ...old,
        ...imp,
        id: old.id,
        created_at: old.created_at || imp.created_at,
        updated_at: imp.updated_at,
        last_verified_at: imp.last_verified_at,
        status: 'active',
      });
      seen.add(key);
    } else {
      merged.push(imp);
      if (key) seen.add(key);
    }
  }
  for (const p of existing || []) {
    const key = p.source_url || p.id;
    const isFromImportedAg = imported.some(i => i.agency_id === p.agency_id);
    if (isFromImportedAg && key && !seen.has(key) && p.status === 'active') {
      merged.push({ ...p, status: 'expired', updated_at: new Date().toISOString() });
    } else if (!isFromImportedAg) {
      merged.push(p);
    }
  }
  return merged;
}

async function readJSON(p) {
  try {
    const s = await fs.readFile(p, 'utf8');
    return JSON.parse(s);
  } catch {
    return [];
  }
}

async function writeJSON(p, data) {
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, JSON.stringify(data, null, 2), 'utf8');
}

function normalizePromo(base) {
  const now = new Date().toISOString();
  const images = base.images && base.images.length ? base.images : (base.image ? [base.image] : []);
  return {
    id: base.id || makeId(base.agency_id, base.source_url, base.name),
    agency_id: base.agency_id,
    name: cleanText(base.name) || 'Promoción',
    destination: cleanText(base.destination),
    region: cleanText(base.region),
    country: cleanText(base.country) || 'Argentina',
    departure_month: base.departure_month ?? null,
    departure_year: base.departure_year ?? null,
    departure_date: cleanText(base.departure_date),
    duration_days: base.duration_days ?? null,
    duration_nights: base.duration_nights ?? null,
    transport: base.transport || 'otro',
    price: base.price ?? null,
    currency: base.currency || 'ARS',
    price_basis: base.price_basis || 'por persona',
    taxes_fees_note: cleanText(base.taxes_fees_note) || 'Consultar tasas, impuestos y cargos adicionales',
    hotel: cleanText(base.hotel),
    meals: cleanText(base.meals),
    accommodation_type: cleanText(base.accommodation_type),
    departure_place: cleanText(base.departure_place),
    financing: cleanText(base.financing),
    availability: cleanText(base.availability),
    description: cleanText(base.description),
    itinerary: cleanText(base.itinerary),
    services_included: cleanText(base.services_included),
    services_not_included: cleanText(base.services_not_included),
    cancellation_conditions: cleanText(base.cancellation_conditions),
    image: images[0] || '',
    images,
    source_url: base.source_url || '',
    status: 'active',
    featured: !!base.featured,
    discount_verified: !!base.discount_verified,
    last_verified_at: now,
    created_at: base.created_at || now,
    updated_at: now,
    verified: true,
  };
}

async function parseNocheYDia() {
  const base = 'https://nocheydiaturismo.com/';
  let html = '';
  try {
    html = await fetchHTML(base);
  } catch (e) {
    console.warn('nocheydiaturismo: no pude leer home', e.message);
  }
  const $ = cheerio.load(html || '');
  const promos = [];
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href') || '';
    const text = cleanText($(a).text());
    if (!text || text.length < 4) return;
    if (!href.includes('paquete') && !href.includes('promocion') && !href.includes('viaje') && !href.includes('destino')) return;
    if (href.startsWith('#')) return;
    const full = absolutize(href, base);
    if (!full.startsWith(base)) return;
    promos.push({ name: text, source_url: full });
  });
  $('.elementor-post__title a, .card-title a, .woocommerce-loop-product__title a, .package-title a').each((_, a) => {
    const href = $(a).attr('href') || '';
    const name = cleanText($(a).text());
    if (!name) return;
    const full = absolutize(href, base);
    promos.push({ name, source_url: full });
  });
  const unique = [];
  const seen = new Set();
  for (const p of promos) {
    if (p.source_url && !seen.has(p.source_url)) {
      seen.add(p.source_url);
      unique.push(p);
    }
  }
  const out = [];
  for (const u of unique.slice(0, 50)) {
    out.push(normalizePromo({ agency_id: 'noche-y-dia', ...u }));
    await sleep(150);
  }
  return out;
}

async function parsePedraza() {
  const base = 'https://pedraza.com.ar/';
  let html = '';
  try {
    html = await fetchHTML(base);
  } catch (e) {
    console.warn('pedraza: error', e.message);
  }
  const $ = cheerio.load(html || '');
  const items = [];
  $('a[href*="paquete"], a[href*="promocion"], a[href*="viaje"], .wpb_content_element a, .card a, .tour-item a').each((_, a) => {
    const href = $(a).attr('href') || '';
    const name = cleanText($(a).text());
    if (!name || name.length < 3) return;
    const full = absolutize(href, base);
    if (full.includes('#')) return;
    items.push({ name, source_url: full });
  });
  const unique = [];
  const seen = new Set();
  for (const it of items) {
    if (it.source_url && !seen.has(it.source_url)) {
      seen.add(it.source_url);
      unique.push(it);
    }
  }
  const out = [];
  for (const u of unique.slice(0, 50)) {
    out.push(normalizePromo({ agency_id: 'pedraza', ...u }));
    await sleep(150);
  }
  return out;
}

async function parseMeridiano() {
  const base = 'https://www.meridianoturismo.com.ar/';
  let html = '';
  try {
    html = await fetchHTML(base);
  } catch (e) {
    console.warn('meridiano: error', e.message);
  }
  const $ = cheerio.load(html || '');
  const items = [];
  $('.swiper-slide a, .wp-block-group a, .elementor-widget a, a[href*="paquete"], .card a').each((_, a) => {
    const href = $(a).attr('href') || '';
    const name = cleanText($(a).text());
    if (!name || name.length < 3) return;
    const full = absolutize(href, base);
    if (full.includes('#') || full === base) return;
    items.push({ name, source_url: full });
  });
  const unique = [];
  const seen = new Set();
  for (const it of items) {
    if (it.source_url && !seen.has(it.source_url)) {
      seen.add(it.source_url);
      unique.push(it);
    }
  }
  const out = [];
  for (const u of unique.slice(0, 50)) {
    out.push(normalizePromo({ agency_id: 'meridiano', ...u }));
    await sleep(150);
  }
  return out;
}

async function parseOeste() {
  const base = 'https://www.oesteviajes.com/';
  let html = '';
  try {
    html = await fetchHTML(base);
  } catch (e) {
    console.warn('oesteviajes: error', e.message);
  }
  const $ = cheerio.load(html || '');
  const items = [];
  $('a[href]').each((_, a) => {
    const href = $(a).attr('href') || '';
    const name = cleanText($(a).text());
    if (!name || name.length < 4) return;
    const low = href.toLowerCase();
    if (!low.includes('paquete') && !low.includes('promoc') && !low.includes('viaje') && !low.includes('bus') && !low.includes('aereo') && !low.includes('crucero')) return;
    if (href.startsWith('#')) return;
    const full = absolutize(href, base);
    if (full === base) return;
    items.push({ name, source_url: full });
  });
  $('.entry-title a, .post-title a, .product-title a').each((_, a) => {
    const href = $(a).attr('href') || '';
    const name = cleanText($(a).text());
    if (!name) return;
    const full = absolutize(href, base);
    items.push({ name, source_url: full });
  });
  const unique = [];
  const seen = new Set();
  for (const it of items) {
    if (it.source_url && !seen.has(it.source_url)) {
      seen.add(it.source_url);
      unique.push(it);
    }
  }
  const out = [];
  for (const u of unique.slice(0, 50)) {
    out.push(normalizePromo({ agency_id: 'oeste-viajes', ...u }));
    await sleep(150);
  }
  return out;
}

async function main() {
  console.log('Iniciando importación de promociones...');
  const [agencias, existentes] = await Promise.all([
    readJSON(AGENCIES_PATH),
    readJSON(PROMOTIONS_PATH),
  ]);

  let todasImportadas = [];
  try {
    const r1 = await parseNocheYDia();
    todasImportadas.push(...r1);
    console.log(`Noche y Día: ${r1.length}`);
  } catch (e) { console.warn('Error Noche y Día:', e.message); }
  await sleep(400);

  try {
    const r2 = await parsePedraza();
    todasImportadas.push(...r2);
    console.log(`Pedraza: ${r2.length}`);
  } catch (e) { console.warn('Error Pedraza:', e.message); }
  await sleep(400);

  try {
    const r3 = await parseMeridiano();
    todasImportadas.push(...r3);
    console.log(`Meridiano: ${r3.length}`);
  } catch (e) { console.warn('Error Meridiano:', e.message); }
  await sleep(400);

  try {
    const r4 = await parseOeste();
    todasImportadas.push(...r4);
    console.log(`Oeste Viajes: ${r4.length}`);
  } catch (e) { console.warn('Error Oeste:', e.message); }

  const dedup = [];
  const s = new Set();
  for (const p of todasImportadas) {
    if (p.source_url && !s.has(p.source_url)) {
      s.add(p.source_url);
      dedup.push(p);
    } else if (!p.source_url && p.id && !s.has(p.id)) {
      s.add(p.id);
      dedup.push(p);
    }
  }

  const fusionadas = mergePromos(existentes, dedup);
  await writeJSON(PROMOTIONS_PATH, fusionadas);
  console.log(`\n✅ Importación completada`);
  console.log(`Detectadas: ${dedup.length}`);
  console.log(`Total en promotions.json: ${fusionadas.length}`);
}
main().catch(e => {
  console.error('ERROR:', e);
  process.exit(1);
});
