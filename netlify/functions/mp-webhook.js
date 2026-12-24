import crypto from 'node:crypto';
import { getConfig } from './lib/config.js';
import { json, readRawBody } from './lib/http.js';
import { sb, rpc } from './lib/supabase.js';
import { mp } from './lib/mercadopago.js';

function firmaValida(rawBody, headers, secret) {
  const firma = String(headers['x-signature'] || '');
  const requestId = String(headers['x-request-id'] || '');
  const partes = {};
  for (const trozo of firma.split(',')) {
    const [clave, valor] = trozo.split('=');
    if (clave && valor) partes[clave.trim()] = valor.trim();
  }

  const ts = partes.ts;
  const v1 = partes.v1;
  if (!ts || !v1) return false;

  let dataId = '';
  try {
    dataId = String(JSON.parse(rawBody)?.data?.id ?? '');
  } catch {
    return false;
  }

  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const esperado = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  const a = Buffer.from(esperado, 'hex');
  const b = Buffer.from(v1, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function marcarEvento(id, ok, error = null) {
  if (!id) return;
  await sb(`payment_events?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: { processed_ok: ok, error }
  });
}

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Método no permitido' });

  try {
    const cfg = getConfig(['MP_WEBHOOK_SECRET', 'MP_ACCESS_TOKEN', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);
    const raw = readRawBody(event);

    if (!firmaValida(raw, event.headers || {}, cfg.MP_WEBHOOK_SECRET)) {
      console.warn('Webhook MP rechazado: firma inválida');
      return json(401, { error: 'Firma inválida' });
    }

    const notificacion = JSON.parse(raw);
    if (notificacion.type !== 'payment' || !notificacion.data?.id) {
      return json(200, { received: true, ignored: true });
    }

    const paymentId = String(notificacion.data.id);
    const requestId = String(event.headers['x-request-id'] || 'sin-request-id');

    // Reconciliación: nunca confiamos solo en el body del webhook.
    const payment = await mp(`/payments/${encodeURIComponent(paymentId)}`);
    const bookingId = String(payment.external_reference || '');
    const estadoPago = String(payment.status || '').toLowerCase();
    const eventKey = `${requestId}|${notificacion.action || ''}|${paymentId}|${estadoPago}`;

    const existe = await sb(`payment_events?select=id&event_key=eq.${encodeURIComponent(eventKey)}&limit=1`);
    if (Array.isArray(existe) && existe.length) {
      return json(200, { received: true, duplicate: true });
    }

    let evento;
    try {
      const insertados = await sb('payment_events', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          event_key: eventKey,
          mp_payment_id: paymentId,
          booking_id: bookingId || null,
          payload: {
            notification: notificacion,
            payment: {
              id: payment.id,
              status: payment.status,
              status_detail: payment.status_detail,
              transaction_amount: payment.transaction_amount,
              currency_id: payment.currency_id,
              external_reference: payment.external_reference
            }
          },
          processed_ok: false
        }
      });
      evento = Array.isArray(insertados) ? insertados[0] : null;
    } catch (error) {
      if (error.data?.code === '23505' || /duplicate key/i.test(error.message)) {
        return json(200, { received: true, duplicate: true });
      }
      throw error;
    }

    if (!bookingId) {
      await marcarEvento(evento?.id, false, 'Pago sin external_reference');
      return json(200, { received: true, error: 'Sin reserva asociada' });
    }

    const bookings = await sb(`bookings?select=*&id=eq.${encodeURIComponent(bookingId)}&limit=1`);
    const booking = Array.isArray(bookings) ? bookings[0] : null;
    if (!booking) {
      await marcarEvento(evento?.id, false, 'Reserva no encontrada');
      return json(200, { received: true, error: 'Reserva no encontrada' });
    }

    const pagado = Number(payment.transaction_amount);
    const esperado = Number(booking.total_amount);
    if (!Number.isFinite(pagado) || Math.abs(pagado - esperado) > 0.01 || payment.currency_id !== booking.currency) {
      const detalle = `Moneda/monto no coincide: pago=${payment.currency_id} ${pagado}, reserva=${booking.currency} ${esperado}`;
      await marcarEvento(evento?.id, false, detalle);
      return json(200, { received: true, error: 'Monto o moneda no coincide' });
    }

    const ahora = new Date().toISOString();
    const estadoNoPago = ['rejected', 'cancelled', 'expired'].includes(estadoPago);
    const revision = ['refunded', 'charged_back', 'authorized'].includes(estadoPago);

    if (estadoPago === 'approved' && booking.status !== 'paid') {
      await sb(`bookings?id=eq.${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: 'paid',
          confirmed_at: ahora,
          mp_payment_id: paymentId,
          mp_payment_status: estadoPago,
          last_webhook_at: ahora,
          cupo_hold_applied: false
        }
      });
      await marcarEvento(evento?.id, true);
      return json(200, { received: true, booking_status: 'paid' });
    }

    if (estadoNoPago && booking.status === 'pending_payment') {
      if (booking.cupo_hold_applied) {
        await rpc('liberar_cupo', {
          p_promotion_id: booking.promotion_id,
          p_qty: booking.qty
        });
      }
      await sb(`bookings?id=eq.${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: estadoPago === 'expired' ? 'expired' : 'cancelled',
          mp_payment_id: paymentId,
          mp_payment_status: estadoPago,
          last_webhook_at: ahora,
          cupo_hold_applied: false
        }
      });
      await marcarEvento(evento?.id, true);
      return json(200, { received: true, booking_status: 'cancelled' });
    }

    if (revision && booking.status === 'paid') {
      await sb(`bookings?id=eq.${encodeURIComponent(bookingId)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: {
          status: 'manual_review',
          mp_payment_status: estadoPago,
          last_webhook_at: ahora,
          notes: `${booking.notes || ''} | Revisar ${estadoPago}`.trim().slice(0, 1000)
        }
      });
      await marcarEvento(evento?.id, true);
      return json(200, { received: true, booking_status: 'manual_review' });
    }

    await sb(`bookings?id=eq.${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        mp_payment_status: estadoPago,
        last_webhook_at: ahora
      }
    });
    await marcarEvento(evento?.id, true);
    return json(200, { received: true, status: estadoPago });
  } catch (error) {
    console.error('mp-webhook error:', error);
    // Respondemos 500 para que MP reintente; el event_key evita duplicados.
    return json(500, { error: 'No se pudo procesar el webhook' });
  }
};
