const fs=require('fs');
const path=require('path');
const promosPath=path.join(__dirname,'..','data','promotions.json');
const batchPath=process.argv[2];
if(!batchPath){ console.error('usage: node merge_nyd_batch.cjs <batch.cjs>'); process.exit(1); }
const batch = batchPath.endsWith('.json') ? JSON.parse(fs.readFileSync(path.resolve(batchPath),'utf8')) : require(path.resolve(batchPath));
const existing=JSON.parse(fs.readFileSync(promosPath,'utf8'));

function parseFecha(s){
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
const now=new Date().toISOString();
const today=now.slice(0,10);

const mapped = batch.filter(p=>p && p.url && p.destino).map(p=>{
  const dep=parseFecha(p.fecha);
  const d=dep?new Date(dep+'T00:00:00Z'):null;
  const month=d?monthName(d.getUTCMonth()+1):null;
  const year=d?d.getUTCFullYear():null;
  const dur=parseDur(p.duracion);
  const transport=normTransport(p.transporte);
  const id=`nyd-${String(p.url).split('/').pop()}`;
  const title=`${p.destino} - ${dur.days?dur.days+' días / '+dur.nights+' noches':''}`.trim().replace(/ - $/,'');
  const status = dep && dep < today ? 'inactive' : 'active';
  return {
    id,
    agency_id:'noche-y-dia',
    name:title,
    destination:p.destino,
    region:'',
    country:/brasil|praia|macei|porto seguro|cambori|natal|joao pessoa|florian|salvador|porto de galinhas|arraial|buzios|fortaleza|recife|rio de janeiro/i.test(p.destino)?'Brasil':'Argentina',
    departure_month:month,
    departure_year:year,
    departure_date:dep||'',
    duration_days:dur.days,
    duration_nights:dur.nights,
    transport,
    price:null,
    currency:'ARS',
    price_basis:'por persona',
    taxes_fees_note:'Consultar precio actualizado, impuestos y cargos con la agencia',
    hotel:p.hotel||'',
    meals:'',
    accommodation_type:'Hotel',
    departure_place:'',
    financing:'',
    availability:p.disponibilidad||'',
    description:'',
    itinerary:'',
    services_included:[transport, p.hotel?`Hotel ${p.hotel}`:null, dur.nights?`${dur.nights} noches`:null].filter(Boolean).join(', '),
    services_not_included:'',
    cancellation_conditions:'Consultar con la agencia',
    image:'',
    images:[],
    source_url:p.url,
    status,
    featured:false,
    discount_verified:false,
    last_verified_at:now,
    created_at:now,
    updated_at:now,
    verified:true
  };
});

const seen=new Set(existing.map(p=>p.source_url||p.id));
const toAdd=mapped.filter(p=>!seen.has(p.source_url));
const merged=[...existing, ...toAdd];
fs.writeFileSync(promosPath, JSON.stringify(merged,null,2),'utf8');
console.log(JSON.stringify({batch:mapped.length, added:toAdd.length, total:merged.length}));
