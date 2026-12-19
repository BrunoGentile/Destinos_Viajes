const fs = require('fs');
const path = require('path');

function esc(v) {
  if (v === null || v === undefined) return '';
  const s = String(v).replace(/"/g, '""').replace(/\r?\n/g, ' ');
  return /[",\n]/.test(s) ? `"${s}"` : s;
}

const promotions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'promotions.json'), 'utf8'));
const agencies = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'agencies.json'), 'utf8'));

const promoCols = [
  'id', 'agency_id', 'name', 'destination', 'region', 'country',
  'departure_month', 'departure_year', 'departure_date',
  'duration_days', 'duration_nights', 'transport',
  'price', 'currency', 'price_basis', 'taxes_fees_note',
  'hotel', 'meals', 'accommodation_type', 'departure_place', 'financing',
  'availability', 'description', 'services_included', 'services_not_included',
  'cancellation_conditions', 'image', 'source_url', 'status',
  'featured', 'discount_verified', 'last_verified_at', 'created_at', 'updated_at', 'verified'
];

const agencyCols = ['id', 'name', 'website', 'logo', 'description', 'active'];

const promoLines = [promoCols.join(',')];
for (const p of promotions) promoLines.push(promoCols.map(c => esc(p[c])).join(','));
fs.writeFileSync(path.join(__dirname, '..', 'data', 'promotions.csv'), promoLines.join('\n'), 'utf8');

const agencyLines = [agencyCols.join(',')];
for (const a of agencies) agencyLines.push(agencyCols.map(c => esc(a[c])).join(','));
fs.writeFileSync(path.join(__dirname, '..', 'data', 'agencies.csv'), agencyLines.join('\n'), 'utf8');

console.log(`promotions.csv: ${promotions.length} filas`);
console.log(`agencies.csv: ${agencies.length} filas`);
