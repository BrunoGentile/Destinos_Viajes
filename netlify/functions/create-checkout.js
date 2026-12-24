import { getConfig } from './lib/config.js';
import { json, readJson } from './lib/http.js';
import { sb, rpc } from './lib/supabase.js';
import { mp } from './lib/mercadopago.js';

class PublicError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
    this.public = true;
  }
}

const limpio = (v, max = 200) => String(v ?? '').trim().slice(0, max);

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Método no permitido' });

  let bookingCreada = null;
  let cupoReservado = false;

  try {
    const body = readJson(event);
    const promotionId = limpio(body.promotion_id, 120);
    const qty = Number(body.qty);
    const customerName = limpio(body.customer_name, 100);
    const customerEmail = limpio(body.customer_email, 160).toLowerCase();
    const customerPhone = limpio(body.customer_phone, 40);
    const requestKey = limpio(body.request_key, 120);

    if (!promotionId) throw new PublicError('Falta la promoción.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new PublicError('La cantidad debe estar entre 1 y 20.');
    if (customerName.length < 2) throw new PublicError('Ingresá tu nombre.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) throw new PublicError('Ingresá un email válido.');
    if (!requestKey || !/^[A-Za-z0-9_-]{8,120}$/.test(requestKey)) {
      throw new PublicError('Request inválido. Recargá la página e intentá de nuevo.');
    }

    // Idempotencia: si el navegador reintenta, devolvemos la misma reserva.
    const existentes = await sb(`bookings?select=*&request_key=eq.${encodeURIComponent(requestKey)}&limit=1`);
    if (Array.isArray(existentes) && existentes.length) {
      const previa = existentes[0];
      if (previa.checkout_url && previa.status === 'pending_payment') {
        return json(200, {
          booking_id: previa.id,
          init_point: previa.checkout_url,
          reutilizada: true
        });
      }
      throw new PublicError('Esta solicitud ya fue procesada.', 409);
    }

    const promos = await sb(
      `promotions?select=id,agency_id,name,destination,price,currency,price_basis,status,source_url&id=eq.${encodeURIComponent(promotionId)}&limit=1`
    );
    const promo = Array.isArray(promos) ? promos[0] : null;
    if (!promo || promo.status !== 'active') throw new PublicError('La promoción no está disponible.', 404);

    const precio = Number(promo.price);
    if (!Number.isFinite(precio) || precio <= 0 || !promo.currency) {
      throw new PublicError('Esta promoción no tiene precio publicado para pago online. Consultá por WhatsApp.', 422);
    }

    // Cupo atómico: se reserva antes de generar la preferencia.
    const okCupo = await rpc('reservar_cupo', { p_promotion_id: promotionId, p_qty: qty });
    if (!okCupo) throw new PublicError('No hay cupo disponible para la cantidad solicitada.', 409);
    cupoReservado = true;

    const cfg = getConfig(['SITE_URL']);
    const holdMin = Number.isFinite(cfg.CHECKOUT_HOLD_MINUTES) && cfg.CHECKOUT_HOLD_MINUTES > 0
      ? cfg.CHECKOUT_HOLD_MINUTES
      : 30;
    const total = Math.round((precio * qty + Number.EPSILON) * 100) / 100;

    const inserts = await sb('bookings', {
      method: 'POST',
      prefer: 'return=representation',
      body: {
        request_key: requestKey,
        promotion_id: promotionId,
        agency_id: promo.agency_id,
        customer_name: customerName,
        customer_email: customerEmail || null,
        customer_phone: customerPhone || null,
        qty,
        unit_price: precio,
        currency: promo.currency,
        total_amount: total,
        status: 'pending_payment',
        cupo_hold_applied: true,
        hold_expires_at: new Date(Date.now() + holdMin * 60_000).toISOString(),
        notes: `Origen: ${promo.source_url || 'no declarado'}`
      }
    });
    bookingCreada = Array.isArray(inserts) ? inserts[0] : null;
    if (!bookingCreada?.id) throw new Error('No se pudo crear la reserva');

    const titulo = `${promo.name || 'Paquete'}${promo.destination ? ' - ' + promo.destination : ''}`.slice(0, 120);
    const notificationUrl = cfg.MP_WEBHOOK_URL || `${cfg.SITE_URL}/api/mp-webhook`;
    const baseUrl = cfg.SITE_URL.replace(/\/$/, '');

    const preference = {
      items: [{
        id: promo.id,
        title: titulo,
        description: `Reserva ${bookingCreada.id} · ${promo.name || 'Paquete'}`,
        quantity: qty,
        currency_id: promo.currency,
        unit_price: precio
      }],
      payer: {
        name: customerName,
        email: customerEmail || undefined
      },
      external_reference: bookingCreada.id,
      back_urls: {
        success: `${baseUrl}/reserva-confirmada.html?booking=${encodeURIComponent(bookingCreada.id)}`,
        pending: `${baseUrl}/reserva-confirmada.html?booking=${encodeURIComponent(bookingCreada.id)}`,
        failure: `${baseUrl}/reserva-confirmada.html?booking=${encodeURIComponent(bookingCreada.id)}&fallido=1`
      },
      auto_return: 'approved',
      notification_url: notificationUrl,
      metadata: {
        booking_id: bookingCreada.id,
        promotion_id: promotionId
      }
    };

    const pref = await mp('/checkout/preferences', {
      method: 'POST',
      body: preference,
      idempotencyKey: `checkout-${bookingCreada.id}`
    });
    if (!pref?.init_point) throw new Error('Mercado Pago no devolvió init_point');

    await sb(`bookings?id=eq.${encodeURIComponent(bookingCreada.id)}`, {
      method: 'PATCH',
      prefer: 'return=minimal',
      body: {
        mp_preference_id: pref.id,
        checkout_url: pref.init_point
      }
    });

    return json(200, {
      booking_id: bookingCreada.id,
      init_point: pref.init_point,
      status: 'pending_payment'
    });
  } catch (error) {
    if (bookingCreada?.id) {
      try {
        if (cupoReservado) {
          await rpc('liberar_cupo', {
            p_promotion_id: bookingCreada.promotion_id,
            p_qty: bookingCreada.qty
          });
        }
        await sb(`bookings?id=eq.${encodeURIComponent(bookingCreada.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            status: 'cancelled',
            cupo_hold_applied: false,
            notes: `Cancelada automáticamente: ${String(error.message || error).slice(0, 300)}`
          }
        });
      } catch (cleanupError) {
        console.error('Error en limpieza de reserva:', cleanupError);
      }
    }

    if (error.public) return json(error.status, { error: error.message });
    console.error('create-checkout error:', error);
    return json(500, { error: 'No se pudo iniciar el pago. Intentá nuevamente.' });
  }
};
