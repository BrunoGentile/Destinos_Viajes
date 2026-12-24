import { getConfig } from './config.js';

export async function mp(path, { method = 'GET', body, idempotencyKey } = {}) {
  const cfg = getConfig(['MP_ACCESS_TOKEN']);
  const headers = {
    Authorization: `Bearer ${cfg.MP_ACCESS_TOKEN}`,
    'Content-Type': 'application/json'
  };
  if (idempotencyKey) headers['X-Idempotency-Key'] = idempotencyKey;

  const resp = await fetch(`https://api.mercadopago.com${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const text = await resp.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!resp.ok) {
    const detalle = typeof data === 'string' ? data : JSON.stringify(data);
    const error = new Error(`Mercado Pago ${resp.status}: ${detalle}`);
    error.status = resp.status;
    error.data = data;
    throw error;
  }
  return data;
}
