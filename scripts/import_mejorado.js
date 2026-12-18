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

function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
function slugify(s){return (s||'').toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').substring(0,60);}
function cleanText(s){if(!s)return'';return s.replace(/\s+/g,' ').replace(/&nbsp;/g,' ').trim();}
function absolutize(url,base){if(!url)return'';try{if(url.startsWith('http'))return url;if(url.startsWith('//'))return'https:'+url;if(url.startsWith('/'))return new URL(url,base).href;return new URL(url,base).href;}catch{return url;}}
function makeId(agencyId,sourceUrl,name){const b=sourceUrl||(agencyId+'-'+(name||''));return'imp_'+agencyId+'_'+slugify(b).substring(0,80);}

async function fetchHTML(url){
  const res=await fetch(url,{headers:{'User-Agent':USER_AGENT,'Accept':'text/html,*/*;q=0.9'},timeout:30000});
  if(!res.ok) throw new Error('HTTP '+res.status);
  return await res.text();
}
async function readJSON(p){try{return JSON.parse(await fs.readFile(p,'utf8'));}catch{return[];}}
async function writeJSON(p,d){await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,JSON.stringify(d,null,2),'utf8');}
function normalizePromo(base){
  const now=new Date().toISOString();
  const images=base.images&&base.images.length?base.images:(base.image?[base.image]:[]);
  return{id:base.id||makeId(base.agency_id,base.source_url,base.name),agency_id:base.agency_id,name:cleanText(base.name)||'Promoción',destination:cleanText(base.destination),region:'',country:'Argentina',departure_month:null,departure_year:null,departure_date:'',duration_days:null,duration_nights:null,transport:'otro',price:null,currency:'ARS',price_basis:'por persona',taxes_fees_note:'Consultar tasas, impuestos y cargos adicionales',hotel:'',meals:'',accommodation_type:'',departure_place:'',financing:'',availability:'',description:'',itinerary:'',services_included:'',services_not_included:'',cancellation_conditions:'',image:images[0]||'',images,source_url:base.source_url||'',status:'active',featured:false,discount_verified:false,last_verified_at:now,created_at:base.created_at||now,updated_at:now,verified:true};
}
function mergePromos(existing,imported){
  const bySource=new Map();(existing||[]).forEach(p=>{const k=p.source_url||p.id;if(k)bySource.set(k,p);});
  const seen=new Set(),merged=[];
  for(const imp of imported){const k=imp.source_url||imp.id;if(k&&bySource.has(k)){const old=bySource.get(k);merged.push({...old,...imp,id:old.id,created_at:old.created_at,updated_at:imp.updated_at,last_verified_at:imp.last_verified_at,status:'active'});seen.add(k);}else{merged.push(imp);if(k)seen.add(k);}}
  for(const p of existing||[]){const k=p.source_url||p.id;const fromImp=imported.some(i=>i.agency_id===p.agency_id);if(fromImp&&k&&!seen.has(k)&&p.status==='active')merged.push({...p,status:'expired',updated_at:new Date().toISOString()});else if(!fromImp)merged.push(p);}
  return merged;
}
function extractLinks(html,base,patterns){const $=cheerio.load(html);const items=[];$('a[href]').each((_,a)=>{const href=$(a).attr('href')||'';const name=cleanText($(a).text());if(!name||name.length<3)return;const lowH=href.toLowerCase();let ok=false;(patterns||[]).forEach(p=>{if(lowH.includes(p))ok=true;});if(!ok)return;let full=absolutize(href,base);if(full.includes('#')||full===base)return;if(base&&!full.startsWith(base.replace('www.',''))&&!full.startsWith(base))return;items.push({name,source_url:full});});const seen=new Set(),out=[];items.forEach(it=>{if(it.source_url&&!seen.has(it.source_url)){seen.add(it.source_url);out.push(it);}});return out;}

async function crawl(agencyId,base,urls,patterns){let all=[];const list=[base,...(urls||[])];for(const u of list){try{const h=await fetchHTML(u);const links=extractLinks(h,base,patterns);all.push(...links);await sleep(200);}catch(e){console.warn(agencyId+': error en '+u)}}
const seen=new Set(),out=[];all.forEach(it=>{if(it.source_url&&!seen.has(it.source_url)){seen.add(it.source_url);out.push(it);}});return out.map(x=>normalizePromo({agency_id:agencyId,...x}));
}

async function main(){
  const existentes=await readJSON(PROMOTIONS_PATH);
  let todas=[];
  // Noche y Día
  try{todas.push(...await crawl('noche-y-dia','https://nocheydiaturismo.com/',[
    'https://nocheydiaturismo.com/paquetes/',
    'https://nocheydiaturismo.com/promociones/',
    'https://nocheydiaturismo.com/destinos/'
  ],['paquete','promocion','viaje','destino']));console.log('NYD:'+ (todas.filter(x=>x.agency_id==='noche-y-dia').length));}catch(e){}
  await sleep(300);
  // Pedraza
  try{todas.push(...await crawl('pedraza','https://pedraza.com.ar/',[
    'https://pedraza.com.ar/paquetes/',
    'https://pedraza.com.ar/promociones/',
    'https://pedraza.com.ar/viajes/'
  ],['paquete','promocion','viaje']));console.log('Pedraza:'+(todas.filter(x=>x.agency_id==='pedraza').length));}catch(e){}
  await sleep(300);
  // Meridiano
  try{todas.push(...await crawl('meridiano','https://www.meridianoturismo.com.ar/',[
    'https://www.meridianoturismo.com.ar/paquetes/',
    'https://www.meridianoturismo.com.ar/promociones/',
    'https://www.meridianoturismo.com.ar/viajes/'
  ],['paquete','promocion','viaje']));console.log('Meridiano:'+(todas.filter(x=>x.agency_id==='meridiano').length));}catch(e){}
  await sleep(300);
  // Oeste
  try{todas.push(...await crawl('oeste-viajes','https://www.oesteviajes.com/',[
    'https://www.oesteviajes.com/bus/',
    'https://www.oesteviajes.com/aereos/',
    'https://www.oesteviajes.com/cruceros/',
    'https://www.oesteviajes.com/promociones/'
  ],['paquete','promoc','viaje','bus','aereo','crucero']));console.log('Oeste:'+(todas.filter(x=>x.agency_id==='oeste-viajes').length));}catch(e){}
  const fusion=mergePromos(existentes,todas);await writeJSON(PROMOTIONS_PATH,fusion);console.log('Total:'+fusion.length);
}
main();
