# Pagos (Fase 3)

## Flujo

1. El comprador entra a `detalle.html` y aprieta **Reservar y pagar online**.
2. `reservar.html` carga la promoción desde Supabase (anon) **solo para mostrar**.
3. El formulario envía a `/api/create-checkout`:
   - `promotion_id`
   - `qty`
   - `customer_name`, `customer_email`, `customer_phone`
   - `request_key` (UUID generado en el navegador, para idempotencia)
   - **Nunca envía precio**.
4. La Netlify Function:
   - Lee precio, moneda y cupo desde Supabase con `service_role`.
   - Reserva cupo de forma atómica (`reservar_cupo` RPC).
   - Crea la reserva en `bookings` con `status = pending_payment`.
   - Crea la preferencia de Mercado Pago Checkout Pro.
   - Guarda `mp_preference_id` y `checkout_url`.
5. El comprador paga en Mercado Pago.
6. Mercado Pago llama a `/api/mp-webhook`.
7. El webhook:
   - Valida firma HMAC con `MP_WEBHOOK_SECRET`.
   - Vuelve a consultar `/payments/{id}` (reconciliación).
   - Verifica que monto/moneda/external_reference coincidan con la reserva.
   - Si `approved`: pasa la reserva a `paid` y guarda `confirmed_at`.
   - Si `rejected/cancelled/expired`: libera el cupo y cancela la reserva.
   - Si `refunded/charged_back/authorized`: marca `manual_review`.
   - Guarda cada evento en `payment_events` (idempotencia por `event_key`).

**Ninguna reserva se considera confirmada antes del webhook aprobado.**

## Variables de entorno (Netlify)

```text
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
MP_ACCESS_TOKEN=
MP_WEBHOOK_SECRET=
MP_WEBHOOK_URL=https://destinosyviajes.netlify.app/api/mp-webhook
SITE_URL=https://destinosyviajes.netlify.app
CHECKOUT_HOLD_MINUTES=30
CRON_SECRET=
```

- `SUPABASE_ANON_KEY` se usa en frontend (RLS).
- `SUPABASE_SERVICE_ROLE_KEY`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `CRON_SECRET` **solo backend**.
- Nunca poner service_role ni tokens de MP en `js/config.js`.

## Configurar Mercado Pago

1. Crear app en Mercado Pago y obtener `MP_ACCESS_TOKEN`.
2. En **Webhooks**, registrar:
   ```text
   https://destinosyviajes.netlify.app/api/mp-webhook
   ```
   Evento: **Pagos**.
3. Copiar el **secreto de webhook** a `MP_WEBHOOK_SECRET`.
4. En Supabase ejecutar:
   ```text
   supabase/phase3_bookings.sql
   ```

## Firma del webhook

Se valida el header:

```text
x-signature: ts=<timestamp>,v1=<hash>
x-request-id: <id>
```

Manifest:

```text
id:<data.id>;request-id:<x-request-id>;ts:<ts>;
```

HMAC-SHA256 con `MP_WEBHOOK_SECRET`, comparado con `timingSafeEqual`.

## Expirar holds

Si un comprador abandonó el pago, el cupo queda reservado hasta `hold_expires_at`.

Llamar periódicamente:

```bash
curl -X POST https://destinosyviajes.netlify.app/api/expire-holds \
  -H "x-cron-secret: TU_CRON_SECRET"
```

Esto libera cupos y pasa esas reservas a `expired`.

## Seguridad

- El frontend no puede manipular precio, moneda ni estado.
- Las RPC de cupo son `service_role` (revocadas a `anon`/`authenticated`).
- `bookings` y `payment_events` no son escribibles por el público (RLS + service_role).
- El webhook siempre valida contra la API de MP antes de confirmar.
- Sin datos de tarjeta en el repositorio ni en Supabase.
