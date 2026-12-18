const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const promosPath = path.join(root, 'data', 'promotions.json');
const merPath = path.join(__dirname, '_meridiano_extract.json');

const mer = JSON.parse(fs.readFileSync(merPath, 'utf8'));
const existing = JSON.parse(fs.readFileSync(promosPath, 'utf8'));

function slugify(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50); }
function parseFecha(s){
  // "mié, 17/03/27" or "sáb, 06/03/27"
  const m = String(s||'').match(/(\d{2})\/(\d{2})\/(\d{2})/);
  if(!m) return null;
  const day=m[1], mon=m[2], yy=Number(m[3]);
  const year = yy < 100 ? 2000+yy : yy;
  return `${year}-${mon}-${day}`;
}
function monthName(m){
  const names=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  return names[m-1]||null;
}
function parseDur(s){
  const m = String(s||'').match(/(\d+)\s*d[ií]as\s*\/\s*(\d+)\s*noches/i);
  if(!m) return {days:null,nights:null};
  return {days:Number(m[1]), nights:Number(m[2])};
}
function normTransport(t){
  const s=String(t||'').toLowerCase();
  if(s.includes('aéreo')||s.includes('aereo')) return 'Aéreo';
  if(s.includes('semi')) return 'Bus semicama';
  if(s.includes('cama')) return 'Bus cama';
  if(s.includes('crucero')) return 'Crucero';
  if(s.includes('bus')||s.includes('micro')) return 'Bus';
  return t || 'A consultar';
}

const nocheydia = [
  {url:"https://nocheydiaturismo.com/paquete/4474",destino:"Praia Do Frances",fecha:"mié, 17/03/27",transporte:"Aéreo",hotel:"Ponta Verde Frances",duracion:"08 días / 07 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4473",destino:"Merlo",fecha:"mar, 19/01/27",transporte:"Semi-cama",hotel:"Hotel Clima 3",duracion:"06 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4472",destino:"Termas de Copahue",fecha:"sáb, 06/03/27",transporte:"Cama",hotel:"Hotel Termas Copahue",duracion:"07 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4471",destino:"Mendoza con Termas de Cacheuta",fecha:"mar, 20/04/27",transporte:"Semi-cama",hotel:"Hotel Cordón del Plata",duracion:"06 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4470",destino:"Bariloche",fecha:"lun, 01/02/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4469",destino:"Bariloche",fecha:"lun, 01/02/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"6 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4468",destino:"Villa Carlos Paz",fecha:"mar, 27/04/27",transporte:"Semi-cama",hotel:"Hotel El Mirador",duracion:"05 días / 03 Noches",disponibilidad:"9 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4467",destino:"Villa Carlos Paz",fecha:"lun, 22/02/27",transporte:"Semi-cama",hotel:"Hotel El Mirador",duracion:"06 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4466",destino:"Villa Carlos Paz",fecha:"mié, 17/02/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"07 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4465",destino:"Villa Carlos Paz",fecha:"mié, 17/02/27",transporte:"Semi-cama",hotel:"Hotel El Mirador",duracion:"07 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4464",destino:"Villa Carlos Paz",fecha:"lun, 08/02/27",transporte:"Semi-cama",hotel:"Hotel El Mirador",duracion:"07 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4463",destino:"Termas de Federación",fecha:"dom, 21/02/27",transporte:"Semi-cama",hotel:"Hotel Guarumba",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4462",destino:"Termas de Federación",fecha:"mar, 09/02/27",transporte:"Semi-cama",hotel:"Hotel Guarumba",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4461",destino:"San Juan",fecha:"mié, 17/03/27",transporte:"Aéreo",hotel:"América Apart Hotel",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4460",destino:"San Bernardo",fecha:"sáb, 13/02/27",transporte:"Semi-cama",hotel:"Hotel The New Place",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4459",destino:"San Bernardo",fecha:"mar, 09/02/27",transporte:"Semi-cama",hotel:"Hotel The New Place",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4458",destino:"Salta",fecha:"mié, 21/04/27",transporte:"Aéreo",hotel:"Hotel Amerian",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4457",destino:"Salta",fecha:"sáb, 13/03/27",transporte:"Aéreo",hotel:"Hotel Mirador del cerro",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4456",destino:"Praia Do Frances",fecha:"sáb, 10/04/27",transporte:"Aéreo",hotel:"Ponta Verde Frances",duracion:"08 días / 07 Noches",disponibilidad:"4 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4455",destino:"Merlo",fecha:"vie, 12/02/27",transporte:"Semi-cama",hotel:"Hotel Clima 3",duracion:"06 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4454",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 21/04/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4453",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 14/04/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4452",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 07/04/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4451",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 03/03/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4450",destino:"Mar del Plata",fecha:"dom, 28/02/27",transporte:"Semi-cama",hotel:"Hotel Miglierina",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4449",destino:"Mar del Plata",fecha:"mié, 17/02/27",transporte:"Semi-cama",hotel:"Hotel Miglierina",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4448",destino:"Mar del Plata",fecha:"sáb, 13/02/27",transporte:"Semi-cama",hotel:"Hotel Miglierina",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4447",destino:"Mar del Plata",fecha:"lun, 01/02/27",transporte:"Semi-cama",hotel:"Hotel Ortegal",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4446",destino:"Maceió",fecha:"sáb, 10/04/27",transporte:"Aéreo",hotel:"Hotel Ponta Verde",duracion:"08 días / 07 Noches",disponibilidad:"5 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4445",destino:"Jujuy y Humahuaca",fecha:"mié, 14/04/27",transporte:"Aéreo",hotel:"Hotel Ohasis",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4444",destino:"Cataratas",fecha:"sáb, 17/04/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4443",destino:"Cataratas",fecha:"mié, 07/04/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4442",destino:"Cataratas",fecha:"sáb, 06/03/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4441",destino:"Calafate - Ushuaia",fecha:"dom, 11/04/27",transporte:"Aéreo",hotel:"Hotel Tehuel - Hotel Ushuaia",duracion:"07 días / 06 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4440",destino:"Calafate - Ushuaia",fecha:"dom, 14/03/27",transporte:"Aéreo",hotel:"Hotel Tehuel - Hotel Ushuaia",duracion:"07 días / 06 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4439",destino:"Bariloche",fecha:"sáb, 17/04/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4438",destino:"Bariloche",fecha:"sáb, 10/04/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4437",destino:"Bariloche",fecha:"lun, 15/03/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4436",destino:"Bariloche",fecha:"sáb, 13/03/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4435",destino:"Bariloche",fecha:"sáb, 06/03/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4434",destino:"Bariloche",fecha:"lun, 01/03/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4433",destino:"Villa Carlos Paz",fecha:"sáb, 03/04/27",transporte:"Semi-cama",hotel:"Hotel El Mirador",duracion:"05 días / 03 Noches",disponibilidad:"9 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4432",destino:"Porto Seguro",fecha:"vie, 12/03/27",transporte:"Aéreo",hotel:"Hotel Portobello",duracion:"08 días / 07 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4431",destino:"Porto Seguro",fecha:"vie, 12/03/27",transporte:"Aéreo",hotel:"Hotel Portobello",duracion:"08 días / 07 Noches",disponibilidad:"7 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4430",destino:"Porto Seguro",fecha:"vie, 05/03/27",transporte:"Aéreo",hotel:"Hotel Portobello",duracion:"08 días / 07 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4429",destino:"Porto Seguro",fecha:"vie, 05/03/27",transporte:"Aéreo",hotel:"Hotel Portobello",duracion:"08 días / 07 Noches",disponibilidad:"8 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4427",destino:"Mar del Plata",fecha:"sáb, 23/01/27",transporte:"Semi-cama",hotel:"Hotel Ortegal",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4426",destino:"Mar del Plata",fecha:"lun, 11/01/27",transporte:"Semi-cama",hotel:"Hotel Miglierina",duracion:"06 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4425",destino:"Maceió",fecha:"dom, 14/03/27",transporte:"Aéreo",hotel:"Hotel Ponta Verde",duracion:"08 días / 07 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4424",destino:"Villa Carlos Paz",fecha:"jue, 28/01/27",transporte:"Semi-cama",hotel:"Hotel El Mirador",duracion:"06 días / 04 Noches",disponibilidad:"2 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4423",destino:"Villa Carlos Paz",fecha:"sáb, 23/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"07 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4422",destino:"Villa Carlos Paz",fecha:"sáb, 23/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"07 días / 05 Noches",disponibilidad:"11 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4421",destino:"Villa Carlos Paz",fecha:"mar, 19/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"06 días / 04 Noches",disponibilidad:"9 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4420",destino:"Villa Carlos Paz",fecha:"vie, 15/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"06 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4419",destino:"Villa Carlos Paz",fecha:"vie, 15/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"06 días / 04 Noches",disponibilidad:"11 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4418",destino:"Villa Carlos Paz",fecha:"dom, 10/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"07 días / 05 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4417",destino:"Villa Carlos Paz",fecha:"dom, 10/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"07 días / 05 Noches",disponibilidad:"9 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4416",destino:"Villa Carlos Paz",fecha:"mié, 06/01/27",transporte:"Semi-cama",hotel:"Hotel Turin",duracion:"06 días / 04 Noches",disponibilidad:"1 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4415",destino:"San Juan",fecha:"mié, 17/03/27",transporte:"Aéreo",hotel:"América Apart Hotel",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4414",destino:"Salta",fecha:"mié, 21/04/27",transporte:"Aéreo",hotel:"Hotel Amerian",duracion:"05 días / 04 Noches",disponibilidad:"8 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4413",destino:"Salta",fecha:"mié, 21/04/27",transporte:"Aéreo",hotel:"Hotel Mirador del cerro",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4412",destino:"Salta",fecha:"sáb, 10/04/27",transporte:"Aéreo",hotel:"Hotel Amerian",duracion:"05 días / 04 Noches",disponibilidad:"8 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4411",destino:"Salta",fecha:"sáb, 10/04/27",transporte:"Aéreo",hotel:"Hotel Mirador del cerro",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4410",destino:"Salta",fecha:"sáb, 13/03/27",transporte:"Aéreo",hotel:"Hotel Amerian",duracion:"05 días / 04 Noches",disponibilidad:"8 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4409",destino:"Salta",fecha:"sáb, 13/03/27",transporte:"Aéreo",hotel:"Hotel Mirador del cerro",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4408",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 21/04/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4407",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 14/04/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4406",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 07/04/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4405",destino:"Mendoza con Termas de Cacheuta",fecha:"mié, 03/03/27",transporte:"Aéreo",hotel:"Hotel M",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4404",destino:"Jujuy y Humahuaca",fecha:"mié, 14/04/27",transporte:"Aéreo",hotel:"Hotel Ohasis",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4403",destino:"Cataratas",fecha:"mié, 21/04/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4402",destino:"Cataratas",fecha:"sáb, 17/04/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4401",destino:"Cataratas",fecha:"dom, 11/04/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4400",destino:"Cataratas",fecha:"mié, 07/04/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4399",destino:"Cataratas",fecha:"mié, 17/03/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4398",destino:"Cataratas",fecha:"sáb, 06/03/27",transporte:"Aéreo",hotel:"Hotel Carmen",duracion:"05 días / 04 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4397",destino:"Calafate - Ushuaia",fecha:"dom, 11/04/27",transporte:"Aéreo",hotel:"Hotel Tehuel - Hotel Ushuaia",duracion:"07 días / 06 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4396",destino:"Calafate - Ushuaia",fecha:"dom, 14/03/27",transporte:"Aéreo",hotel:"Hotel Tehuel - Hotel Ushuaia",duracion:"07 días / 06 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4395",destino:"Bariloche",fecha:"dom, 25/04/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"12 lugares"},
  {url:"https://nocheydiaturismo.com/paquete/4394",destino:"Bariloche",fecha:"dom, 18/04/27",transporte:"Aéreo",hotel:"Hotel Aguas del Sur",duracion:"06 días / 05 Noches",disponibilidad:"9 lugares"}
];

const now = new Date().toISOString();
const today = now.slice(0,10);

function mapNyd(p){
  const dep = parseFecha(p.fecha);
  const d = dep ? new Date(dep+'T00:00:00Z') : null;
  const month = d ? monthName(d.getUTCMonth()+1) : null;
  const year = d ? d.getUTCFullYear() : null;
  const dur = parseDur(p.duracion);
  const transport = normTransport(p.transporte);
  const id = `nyd-${p.url.split('/').pop()}`;
  const title = `${p.destino} - ${dur.days?dur.days+' días / '+dur.nights+' noches':''}`.trim().replace(/ - $/,'');
  const status = dep && dep < today ? 'inactive' : 'active';
  return {
    id,
    agency_id: 'noche-y-dia',
    name: title,
    destination: p.destino,
    region: '',
    country: /brasil|praia|macei|porto seguro|cambori/i.test(p.destino) ? 'Brasil' : 'Argentina',
    departure_month: month,
    departure_year: year,
    departure_date: dep || '',
    duration_days: dur.days,
    duration_nights: dur.nights,
    transport,
    price: null,
    currency: 'ARS',
    price_basis: 'por persona',
    taxes_fees_note: 'Consultar precio actualizado, impuestos y cargos con la agencia',
    hotel: p.hotel || '',
    meals: '',
    accommodation_type: 'Hotel',
    departure_place: '',
    financing: '',
    availability: p.disponibilidad || '',
    description: '',
    itinerary: '',
    services_included: [transport, p.hotel ? `Hotel ${p.hotel}` : null, dur.nights?`${dur.nights} noches`:null].filter(Boolean).join(', '),
    services_not_included: '',
    cancellation_conditions: 'Consultar con la agencia',
    image: '',
    images: [],
    source_url: p.url,
    status,
    featured: false,
    discount_verified: false,
    last_verified_at: now,
    created_at: now,
    updated_at: now,
    verified: true
  };
}

function destFromUrl(url){
  // .../destino/208-aonuevo2027/1621-bariloche-ano-nuevo-2027/8198-29-12-2026.html
  const s = String(url||'');
  let m = s.match(/\/\d+-([^\/]+)\/\d+-\d{2}-\d{2}-\d{4}\.html/i);
  if(!m) {
    // fallback: pick the slug-like segment that is not the final date segment
    const parts = s.split('/').filter(Boolean);
    const cand = parts.find(p => /^\d+-/.test(p) && !/^\d+-\d{2}-\d{2}-\d{4}\.html$/i.test(p) && !/^(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|aonuevo|cbo|black|diciembre)/i.test(p.replace(/^\d+-/,'')));
    if (cand) m = [null, cand.replace(/^\d+-/, '')];
  }
  if(!m) return null;
  let t = m[1].replace(/-/g,' ').trim();
  t = t.replace(/\s+a[nñ]o nuevo\s*20\d{2}.*$/i,'').trim();
  t = t.replace(/\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s*20\d{2}.*$/i,'').trim();
  t = t.replace(/\s+black navide[ñn]o.*$/i,'').trim();
  t = t.replace(/\s+2x1.*$/i,'').trim();
  t = t.replace(/\s+family plan.*$/i,'').trim();
  t = t.replace(/\s+(domus|atenas|vanes|novator|auditorium).*$/i,'').trim();
  t = t.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
  if (t.toLowerCase()==='carlos paz') t='Villa Carlos Paz';
  if (t.toLowerCase().includes('camboriu')) t='Camboriú, Brasil';
  if (t.toLowerCase()==='villa gesel' || t.toLowerCase()==='gesel') t='Villa Gesell';
  if (t.toLowerCase()==='mar del plata') t='Mar del Plata';
  if (t.toLowerCase()==='cataratas') t='Puerto Iguazú / Cataratas';
  if (t.toLowerCase()==='cbo') t='Camboriú, Brasil';
  return t.trim();
}
function titleFromUrl(url, p){
  const dest = destFromUrl(url) || p.destination || 'Paquete';
  const month = p.month || '';
  const year = p.year || '';
  return `${dest} ${month} ${year}`.trim();
}
function mapMer(p){
  const dep = p.firstDate || null;
  const status = dep && dep < today ? 'inactive' : 'active';
  const dest = (p.destination && p.destination !== 'Meridiano') ? p.destination : (destFromUrl(p.url) || 'Consultar');
  const title = (p.title && p.title !== 'MERIDIANO' && p.title !== 'Meridiano') ? p.title : titleFromUrl(p.url, {...p, destination: dest});
  const urlSlug = slugify((p.url||'').split('/').slice(-2).join('-')).slice(0,50);
  const id = `mer-${urlSlug || (slugify(dest)+'-'+dep||'sfd')}`;
  const transport = normTransport(p.transport);
  return {
    id,
    agency_id: 'meridiano',
    name: title,
    destination: dest,
    region: '',
    country: /brasil|cambori/i.test(p.destination||'') ? 'Brasil' : 'Argentina',
    departure_month: p.month || null,
    departure_year: p.year || null,
    departure_date: dep || '',
    duration_days: p.days || null,
    duration_nights: p.nights || null,
    transport,
    price: p.price || null,
    currency: 'ARS',
    price_basis: 'por persona',
    taxes_fees_note: 'Consultar gastos administrativos/tasas según el paquete',
    hotel: p.hotel || '',
    meals: 'Media pensión (según paquete)',
    accommodation_type: 'Hotel',
    departure_place: 'Buenos Aires (consultar puntos de embarque)',
    financing: '',
    availability: p.datesCount ? `${p.datesCount} fecha(s) de salida publicadas` : '',
    description: '',
    itinerary: '',
    services_included: (p.includes||[]).join(', '),
    services_not_included: 'Asistencia médica, excursiones opcionales (salvo promoción indicada)',
    cancellation_conditions: 'Consultar condiciones con la agencia (promociones pueden no tener devolución)',
    image: '',
    images: [],
    source_url: p.url,
    status,
    featured: false,
    discount_verified: false,
    last_verified_at: now,
    created_at: now,
    updated_at: now,
    verified: true
  };
}

const newNyd = nocheydia.map(mapNyd);
const newMer = mer.map(mapMer).filter(p=>p.destination && p.destination !== 'Meridiano' && p.destination !== 'Consultar');

// Dedup: drop existing items whose source_url matches new ones, or generic junk from previous imports
const newUrls = new Set([...newNyd, ...newMer].map(p=>p.source_url));
const junkNamePatterns = /^(Bus|Cruceros|Aereos|Salidas En Aereo|Verano En Aereo|Salidas En Bus|Todas Las Salidas|Reserva Online)$/i;
const kept = existing.filter(p => {
  if (newUrls.has(p.source_url)) return false;
  // drop obvious generic placeholders with no price and generic name
  if ((p.agency_id === 'oeste-viajes' || p.agency_id === 'meridiano') && !p.price && junkNamePatterns.test(String(p.name||'').trim())) return false;
  // drop old meridiano entries that were generic category pages
  if (p.agency_id === 'meridiano' && !p.price && /meridianoturismo\.com\.ar\/(destinos|sub-categorias)\//.test(p.source_url||'')) return false;
  return true;
});

const merged = [...newMer, ...newNyd, ...kept];
// final dedup by source_url keeping first
const seen = new Set();
const deduped = [];
for (const p of merged) {
  const k = p.source_url || p.id;
  if (seen.has(k)) continue;
  seen.add(k);
  deduped.push(p);
}

fs.writeFileSync(promosPath, JSON.stringify(deduped, null, 2), 'utf8');
console.log(JSON.stringify({
  mer_extracted: mer.length,
  mer_mapped: newMer.length,
  nyd_mapped: newNyd.length,
  existing_kept: kept.length,
  total: deduped.length
}, null, 2));
