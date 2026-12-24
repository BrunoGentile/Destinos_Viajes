import { cargarCatalogo } from './data-source.js';
import { escaparHTML, formatearPrecio, formatearCupo, mesNombre } from './utils.js';

const params = new URLSearchParams(window.location.search);
const id = String(params.get('id') || '');
const resumen = document.getElementById('resumen');
const errorBox = document.getElementById('error');
const form = document.getElementById('formReserva');
const btn = document.getElementById('btnPagar');

let promo = null;

function mostrarError(texto) {
  errorBox.textContent = texto;
  errorBox.style.display = 'block';
}

async function init() {
  if (!id) {
    mostrarError('No se indicó la promoción.');
    btn.disabled = true;
    return;
  }

  try {
    const datos = await cargarCatalogo();
    const agencias = new Map((datos.agencies || []).map(a => [a.id, a.name]));
    promo = (datos.promotions || []).find(p => p.id === id);

    if (!promo) {
      mostrarError('No se encontró la promoción.');
      btn.disabled = true;
      return;
    }

    const precio = formatearPrecio(promo.price, promo.currency, promo.price_basis);
    const cupo = formatearCupo(promo);
    const salida = promo.departure_month
      ? `${mesNombre(promo.departure_month)} ${promo.departure_year || ''}`.trim()
      : (promo.departure_date || 'Consultar');

    resumen.innerHTML = `
      <h2>${escaparHTML(promo.name || 'Promoción')}</h2>
      <p><strong>Destino:</strong> ${escaparHTML(promo.destination || 'Consultar')}</p>
      <p><strong>Agencia:</strong> ${escaparHTML(agencias.get(promo.agency_id) || promo.agency_id || 'Consultar')}</p>
      <p><strong>Salida:</strong> ${escaparHTML(salida)}</p>
      <p><strong>Precio unitario:</strong> ${escaparHTML(precio)}</p>
      ${cupo ? `<p>${escaparHTML(cupo)}</p>` : ''}
      ${promo.source_url ? `<p><a href="${escaparHTML(promo.source_url)}" target="_blank" rel="noopener noreferrer">Ver ficha original</a></p>` : ''}
    `;

    const precioNumero = Number(promo.price);
    if (!Number.isFinite(precioNumero) || precioNumero <= 0 || !promo.currency) {
      mostrarError('Esta promoción no tiene precio publicado para pago online. Consultá por WhatsApp.');
      btn.disabled = true;
    }
  } catch (error) {
    console.error(error);
    mostrarError('No se pudo cargar la promoción. Recargá la página.');
    btn.disabled = true;
  }
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!promo) return;

  btn.disabled = true;
  btn.textContent = 'Redirigiendo...';
  errorBox.style.display = 'none';

  const payload = {
    promotion_id: promo.id,
    qty: Number(document.getElementById('qty').value),
    customer_name: document.getElementById('customer_name').value.trim(),
    customer_email: document.getElementById('customer_email').value.trim(),
    customer_phone: document.getElementById('customer_phone').value.trim(),
    request_key: crypto.randomUUID().replace(/-/g, '')
  };

  try {
    const resp = await fetch('/api/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.init_point) {
      throw new Error(data.error || 'No se pudo iniciar el pago.');
    }
    window.location.href = data.init_point;
  } catch (error) {
    mostrarError(error.message || 'No se pudo iniciar el pago.');
    btn.disabled = false;
    btn.textContent = 'Continuar a Mercado Pago';
  }
});

init();
