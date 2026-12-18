const fs = require('fs');
const path = require('path');

const CATEGORIES = [
  'https://www.meridianoturismo.com.ar/destinos/208-aonuevo2027.html',
  'https://www.meridianoturismo.com.ar/destinos/211-cbo-2027.html',
  'https://www.meridianoturismo.com.ar/destinos/205-enero-verano-2027.html',
  'https://www.meridianoturismo.com.ar/destinos/206-febrero-verano-2027.html',
  'https://www.meridianoturismo.com.ar/destinos/209-diciembre-2x1-2026.html',
  'https://www.meridianoturismo.com.ar/destinos/213-black-navideo26.html',
];

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n').replace(/<\/li>/gi, '\n').replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&#8211;|&ndash;/g, '-').replace(/&#8212;|&mdash;/g, '-')
    .replace(/&aacute;/g,'á').replace(/&eacute;/g,'é').replace(/&iacute;/g,'í').replace(/&oacute;/g,'ó').replace(/&uacute;/g,'ú')
    .replace(/&ntilde;/g,'ñ').replace(/&Ntilde;/g,'Ñ').replace(/&Aacute;/g,'Á').replace(/&Eacute;/g,'É').replace(/&Iacute;/g,'Í').replace(/&Oacute;/g,'Ó').replace(/&Uacute;/g,'Ú')
    .replace(/&#(\d+);/g, (_,n)=>String.fromCharCode(Number(n)))
    .replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/\n\s+/g,'\n').replace(/\n{2,}/g,'\n').trim();
}

const sleep = (ms)=>new Promise(r=>setTimeout(r,ms));
async function fetchText(url, tries=4) {
  for (let i=0;i<tries;i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DestinosyViajesBot/1.0; +https://destinosyviajes.netlify.app/)' } });
      if (res.ok) return await res.text();
      if ((res.status === 429 || res.status >= 500) && i < tries-1) { await sleep(1500*(i+1)); continue; }
      throw new Error(`${res.status} ${url}`);
    } catch (e) {
      if (i < tries-1) { await sleep(1000*(i+1)); continue; }
      throw e;
    }
  }
}
function uniq(arr){ return [...new Set(arr)]; }
function parseDateLine(line) {
  const m = line.match(/(\d{1,2})\.?\s*(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\s*(20\d{2})/i);
  if (!m) return null;
  const months = {enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,octubre:10,noviembre:11,diciembre:12};
  return `${m[3]}-${String(months[m[2].toLowerCase()]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`;
}
function monthYearFromDate(iso){
  if(!iso) return {month:null, year:null};
  const [y,m] = iso.split('-');
  const names = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  return { month: names[Number(m)-1]||null, year: Number(y) };
}
function parsePrice(text) {
  const m = text.match(/Precio\s*x\s*Pasajero\s*:\s*\$?\s*([0-9\.\,]+)/i);
  if (m) return Number(m[1].replace(/\./g,'').replace(/,/g,''));
  return null;
}
function extractDestination(title) {
  let t = (title || '').replace(/\s+/g,' ').trim();
  t = t.split(/–|—/)[0].trim();
  t = t.replace(/\s*[-–]\s*(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\s*20\d{2}.*$/i,'').trim();
  t = t.replace(/\s+(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\s*20\d{2}.*$/i,'').trim();
  t = t.replace(/\s+A[nñ]o\s+Nuevo\s*20\d{2}.*$/i,'').trim();
  t = t.replace(/\s+Semana\s+Santa.*$/i,'').trim();
  t = t.replace(/\s+2x1.*$/i,'').trim();
  t = t.replace(/\s+Navide[ñn][oa].*$/i,'').trim();
  t = t.replace(/\s+Black.*$/i,'').trim();
  t = t.replace(/\s+Family\s+Plan.*$/i,'').trim();
  t = t.replace(/\s+(DOMUS|ATENAS|VANES|NOVATOR|AUDITORIUM).*$/i,'').trim();
  t = t.replace(/\s+\/.*$/,'').trim();
  t = t.toLowerCase().replace(/\b\w/g, c=>c.toUpperCase());
  if (t.toLowerCase() === 'carlos paz') t = 'Villa Carlos Paz';
  if (t.toLowerCase().includes('camboriu') || t.toLowerCase().includes('camboriú') || t.toLowerCase() === 'cbo') t = 'Camboriú, Brasil';
  if (t.toLowerCase() === 'villa gesel' || t.toLowerCase() === 'gesel') t = 'Villa Gesell';
  if (t.toLowerCase() === 'mar del plata') t = 'Mar del Plata';
  if (t.toLowerCase() === 'cataratas') t = 'Puerto Iguazú / Cataratas';
  return t.trim();
}

async function parseDetail(url) {
  const html = await fetchText(url);
  const text = stripHtml(html);
  const titleMatch = html.match(/<h2[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/h2>/i) || html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  let title = titleMatch ? stripHtml(titleMatch[1]) : '';
  if (!title || title.length < 3) {
    const m = text.match(/([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ\s]{3,}\s+(?:Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre|Año Nuevo|Ano Nuevo)[^\n]{0,60})/);
    if (m) title = m[1].trim();
  }
  const price = parsePrice(text);
  const dateLines = [...text.matchAll(/Fecha de Salida:\s*([^\n]+)/gi)].map(m=>m[1].trim());
  const dates = dateLines.map(parseDateLine).filter(Boolean);
  const firstDate = dates[0] || null;
  const {month, year} = monthYearFromDate(firstDate);
  const nd = text.match(/(\d+)\s*d[ií]as\s*\/\s*(\d+)\s*noches?/i);
  const days = nd ? Number(nd[1]) : null;
  const nights = nd ? Number(nd[2]) : null;
  const hotelM = text.match(/alojamiento en\s+([^\.\n]+)/i);
  const hotel = hotelM ? hotelM[1].trim().replace(/\s+/g,' ').slice(0,80) : null;
  const transport = /bus\s+semicama/i.test(text) ? 'Bus semicama' : (/a[eé]reo/i.test(text) ? 'Aéreo' : 'Bus');
  const includes = [];
  if (/media pensi[oó]n/i.test(text)) includes.push('Media pensión');
  if (/desayun/i.test(text)) includes.push('Desayunos');
  if (/cena/i.test(text)) includes.push('Cenas');
  if (/coordinador/i.test(text)) includes.push('Coordinador');
  if (transport.toLowerCase().includes('bus')) includes.push('Bus semicama');
  if (hotel) includes.push(`Alojamiento en ${hotel}`);
  const destination = extractDestination(title || url);
  const lastDate = dates[dates.length-1] || firstDate;
  return { title, destination, price, firstDate, lastDate, datesCount: dates.length, month, year, days, nights, hotel, transport, includes };
}

async function main(){
  const outPath = path.join(__dirname, '_meridiano_extract.json');
  let results = [];
  if (fs.existsSync(outPath)) {
    try { results = JSON.parse(fs.readFileSync(outPath,'utf8')); } catch { results = []; }
  }
  const done = new Set(results.map(r=>r.url));

  const links = [];
  for (const cat of CATEGORIES) {
    try {
      const html = await fetchText(cat);
      const found = [...html.matchAll(/href="(https:\/\/www\.meridianoturismo\.com\.ar\/destino\/[^"]+\.html)"/gi)].map(m=>m[1]);
      for(const f of found) links.push(f);
      console.error(`CAT ${cat} -> ${found.length} links`);
      await sleep(400);
    } catch(e) {
      console.error(`CAT ERR ${cat}: ${e.message}`);
    }
  }
  const unique = uniq(links).filter(u=>!done.has(u));
  console.error(`TOTAL unique new links: ${unique.length} (already done ${done.size})`);

  for (let i=0; i<unique.length; i++) {
    const url = unique[i];
    try {
      const d = await parseDetail(url);
      results.push({ url, ...d });
      console.error(`[${i+1}/${unique.length}] OK ${d.destination} ${d.firstDate} $${d.price}`);
    } catch(e) {
      console.error(`[${i+1}/${unique.length}] ERR ${url}: ${e.message}`);
    }
    if ((i+1) % 5 === 0) fs.writeFileSync(outPath, JSON.stringify(results, null, 2), 'utf8');
    await sleep(700);
  }

  fs.writeFileSync(outPath, JSON.stringify(results, null, 2), 'utf8');
  console.error(`WROTE ${outPath} (${results.length})`);
  console.log(JSON.stringify({count: results.length}));
}

main().catch(e=>{ console.error(e); process.exit(1); });
