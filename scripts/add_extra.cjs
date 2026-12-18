const fs=require('fs');
const path=require('path');
const p=path.join(__dirname,'..','data','promotions.json');
const data=JSON.parse(fs.readFileSync(p,'utf8'));
const now=new Date().toISOString();
const today=now.slice(0,10);
function slug(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)}

const pedraza = [
  {dest:'Villa Carlos Paz', name:'Villa Carlos Paz 5 días / 3 noches (Bus)', days:5,nights:3,transport:'Bus semicama',price:258573,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Mar del Plata', name:'Mar del Plata 4 días / 3 noches (Bus)', days:4,nights:3,transport:'Bus semicama',price:212584,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Mendoza', name:'Mendoza 6 días / 3 noches (Bus)', days:6,nights:3,transport:'Bus semicama',price:315351,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Merlo, San Luis', name:'Merlo San Luis 5 días / 3 noches (Bus)', days:5,nights:3,transport:'Bus semicama',price:193049,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Punta del Este, Uruguay', name:'Punta del Este 5 días / 3 noches (Bus)', days:5,nights:3,transport:'Bus semicama',price:253,currency:'USD',source:'https://pedraza.com.ar/'},
  {dest:'San Rafael', name:'San Rafael 6 días / 3 noches (Bus)', days:6,nights:3,transport:'Bus semicama',price:315351,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Puerto Iguazú / Cataratas', name:'Iguazú Jet 4 días / 3 noches (Avión)', days:4,nights:3,transport:'Aéreo',price:381801,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'El Calafate', name:'Glaciar Perito Moreno 5 días / 4 noches (Avión)', days:5,nights:4,transport:'Aéreo',price:598872,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Capilla del Monte', name:'Capilla del Monte 5 días / 3 noches (Bus)', days:5,nights:3,transport:'Bus semicama',price:206294,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'San Bernardo', name:'San Bernardo 3 días / 2 noches (Bus)', days:3,nights:2,transport:'Bus semicama',price:176492,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'San Miguel, Córdoba', name:'Sierras de Córdoba - San Miguel Plaza Hotel 5 días / 3 noches (Bus)', days:5,nights:3,transport:'Bus semicama',price:467129,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Colón, Entre Ríos', name:'Colón Entre Ríos 4 días / 3 noches (Bus)', days:4,nights:3,transport:'Bus semicama',price:235066,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Punta Mogotes', name:'Punta Mogotes 4 días / 3 noches (Bus)', days:4,nights:3,transport:'Bus semicama',price:654115,currency:'ARS',source:'https://pedraza.com.ar/'},
  {dest:'Concordia, Entre Ríos', name:'Concordia Entre Ríos 4 días / 3 noches (Bus)', days:4,nights:3,transport:'Bus semicama',price:181135,currency:'ARS',source:'https://pedraza.com.ar/'},
].map((x,i)=>({
  id:`ped-${slug(x.dest)}-${x.days}d-${x.nights}n-${x.transport==='Aéreo'?'aereo':'bus'}-${i}`,
  agency_id:'pedraza',
  name:x.name,
  destination:x.dest,
  region:'',
  country:/uruguay|punta del este/i.test(x.dest)?'Uruguay':'Argentina',
  departure_month:null,
  departure_year:null,
  departure_date:'',
  duration_days:x.days,
  duration_nights:x.nights,
  transport:x.transport,
  price:x.price,
  currency:x.currency,
  price_basis:'por persona',
  taxes_fees_note:'Tarifa por persona + tasas e impuestos. Base habitación triple/cuádruple. Consultar con la agencia.',
  hotel:'',
  meals:'',
  accommodation_type:'Hotel',
  departure_place:'',
  financing:'',
  availability:'Consultar disponibilidad y fecha de salida con la agencia',
  description:'Oferta publicada en la web de Pedraza Viajes. Confirmar fecha de salida, hotel y servicios incluidos antes de reservar.',
  itinerary:'',
  services_included:`${x.transport}, alojamiento ${x.nights} noches`,
  services_not_included:'',
  cancellation_conditions:'Consultar con la agencia',
  image:'',
  images:[],
  source_url:x.source,
  status:'active',
  featured:false,
  discount_verified:false,
  last_verified_at:now,
  created_at:now,
  updated_at:now,
  verified:true
}));

const oeste = [
  {dest:'San Carlos de Bariloche', name:'Bariloche 7 días / 4 noches (Bus semicama)', days:7,nights:4,transport:'Bus semicama',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/bariloche',hotel:'Meridien Suite',meals:'Media pensión (desayuno y cena, sin bebida)',includes:'Bus semicama ida y vuelta con coordinador, 4 noches en Meridien Suite (centro), media pensión (desayuno y cena)'},
  {dest:'Villa Carlos Paz', name:'Villa Carlos Paz en bus (Oeste Viajes)', days:null,nights:null,transport:'Bus',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/carlospaz',hotel:'',meals:'',includes:''},
  {dest:'La Falda', name:'La Falda en bus (Oeste Viajes)', days:null,nights:null,transport:'Bus',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/lafalda',hotel:'',meals:'',includes:''},
  {dest:'Merlo, San Luis', name:'Merlo en bus (Oeste Viajes)', days:null,nights:null,transport:'Bus',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/merlo',hotel:'',meals:'',includes:''},
  {dest:'San Rafael', name:'San Rafael en bus (Oeste Viajes)', days:null,nights:null,transport:'Bus',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/sanrafael',hotel:'',meals:'',includes:''},
  {dest:'Mendoza', name:'Mendoza en bus (Oeste Viajes)', days:null,nights:null,transport:'Bus',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/mendoza',hotel:'',meals:'',includes:''},
  {dest:'Costa Atlántica', name:'Costa Atlántica en bus (Oeste Viajes)', days:null,nights:null,transport:'Bus',price:null,currency:'ARS',source:'https://www.oesteviajes.com/paquetes-en-bus/costa',hotel:'',meals:'',includes:''},
].map((x,i)=>({
  id:`oeste-${slug(x.dest)}-${i}`,
  agency_id:'oeste-viajes',
  name:x.name,
  destination:x.dest,
  region:'',
  country:'Argentina',
  departure_month:null,
  departure_year:null,
  departure_date:'',
  duration_days:x.days,
  duration_nights:x.nights,
  transport:x.transport,
  price:x.price,
  currency:x.currency,
  price_basis:'por persona',
  taxes_fees_note:'Consultar precio actualizado, tasas e impuestos con la agencia',
  hotel:x.hotel||'',
  meals:x.meals||'',
  accommodation_type:x.hotel?'Hotel':'',
  departure_place:'',
  financing:'',
  availability:'Consultar fechas y disponibilidad con la agencia',
  description:'Promoción publicada por Oeste Viajes. Confirmar precio, fechas y servicios antes de reservar.',
  itinerary:'',
  services_included:x.includes||'',
  services_not_included:'',
  cancellation_conditions:'Consultar con la agencia',
  image:'',
  images:[],
  source_url:x.source,
  status:'active',
  featured:false,
  discount_verified:false,
  last_verified_at:now,
  created_at:now,
  updated_at:now,
  verified:true
}));

const newOnes = [...pedraza, ...oeste];
const urls = new Set(newOnes.map(x=>x.source_url+'|'+x.name));
const existingUrls = new Set(data.map(x=>x.source_url+'|'+x.name));
const toAdd = newOnes.filter(x=>!existingUrls.has(x.source_url+'|'+x.name));

// also remove old generic oeste junk
const junk = /^(Bus|Cruceros|Aereos|Salidas En Aereo|Verano En Aereo|Salidas En Bus|Todas Las Salidas|Reserva Online)$/i;
const cleaned = data.filter(p => {
  if (p.agency_id==='oeste-viajes' && !p.price && junk.test(String(p.name||'').trim())) return false;
  // remove old oeste generic with no real info (we replaced)
  if (p.agency_id==='oeste-viajes' && !p.price && ['Bus','Cruceros'].includes(p.name)) return false;
  return true;
});

const merged=[...cleaned, ...toAdd];
// dedup by id
const seen=new Set();
const final=[];
for(const p of merged){ if(seen.has(p.id)) continue; seen.add(p.id); final.push(p); }
fs.writeFileSync(p, JSON.stringify(final,null,2),'utf8');
console.log(JSON.stringify({before:data.length, added:toAdd.length, total:final.length}));
