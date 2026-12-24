# Supabase (Fase 0 → 2)

## Fase 0: base segura

### 1) Crear proyecto
- Crear proyecto en Supabase.
- Copiar `Project URL` y `anon public key`.
- La `service_role key` se usa SOLO en Netlify Functions (nunca en frontend).

### 2) Crear tablas y RLS
En SQL Editor, ejecutar en este orden:
1. `schema.sql`
2. `rls.sql`

### 3) Importar datos actuales (sin perderlos)
Usar los CSV ya generados:
- `data/agencies.csv` -> tabla `agencies`
- `data/promotions.csv` -> tabla `promotions`

En Table Editor > Import CSV. Revisar tipos (price numérico, fechas, booleans).

### 4) Conectar frontend
En `js/config.js` completar:
```js
SUPABASE_URL: 'https://TU-PROYECTO.supabase.co',
SUPABASE_ANON_KEY: 'TU_ANON_KEY'
```

El frontend intentará Supabase primero; si falla, cae a Google Apps Script / JSON local.

### 5) Admin inicial
Cuando el admin inicie sesión con Google (Fase 1), correr `seed_admin.sql` con su email.

---

## Fase 1: Auth + RBAC
Ejecutar:

1. `phase1_auth.sql` (trigger de perfil al primer login con Google).

En Supabase:
- Habilitar provider **Google**.
- Site URL: `https://destinosyviajes.netlify.app`
- Redirect URL: `https://destinosyviajes.netlify.app/app/index.html`

Los usuarios nuevos quedan como `seller` + `active = false` hasta que un admin los habilite.

---

## Fase 2: Promociones y cupos
Ejecutar en SQL Editor:

```text
phase2_cupos.sql
```

Qué agrega:
- `cupo_total`, `cupo_reservado`, `cupo_bloqueado` y `cupo_disponible` (calculado).
- Validación: reservados + bloqueados nunca superan el total.
- Trigger que fuerza `agency_id` desde el perfil cuando crea una agencia.
- Trigger que impide que una agencia auto-marque `featured`, `discount_verified` o `verified`.
- Tabla `promotion_audit` (solo admin puede leerla).
- Política RLS de borrado para agencia sobre sus propias promociones.

Paneles:
- Admin: `/app/promociones.html`
- Empresa: `/app/promociones.html`

Reglas:
- La agencia solo ve/edita/borra promociones donde `agency_id` = su perfil.
- El admin ve y gestiona todas.
- El catálogo público sigue leyendo solo `status = 'active'`.
- Si `cupo_total` es NULL, se muestra “Consultar”; nunca se inventa disponibilidad.

---

## Fase 3: Checkout Pro + webhook
Ejecutar en SQL Editor:

```text
phase3_bookings.sql
```

Qué agrega:
- `request_key` en `bookings` (idempotencia del checkout).
- `checkout_url`, `confirmed_at`, `hold_expires_at`, `cupo_hold_applied`, `mp_payment_status`, `last_webhook_at`.
- `payment_events` permite varios eventos por pago (ya no `mp_payment_id unique`).
- RPC `reservar_cupo` / `liberar_cupo` atómicas, ejecutables solo por `service_role`.

Funciones Netlify:
- `create-checkout` → crea reserva pendiente y preferencia de MP.
- `mp-webhook` → valida firma, consulta MP, confirma o libera cupo.
- `expire-holds` → libera cupos abandonados.

Ver `docs/PAYMENTS.md` para variables y configuración de Mercado Pago.

---

## Seguridad
- RLS habilitado en todas las tablas.
- Catálogo público: solo lectura de promociones `active` y agencias `active`.
- Reservas/pagos: no se insertan desde frontend público; se harán con Netlify Functions + service_role (Fase 3).
- Nunca exponer `service_role` ni tokens de Mercado Pago.
- El botón de Google usa Supabase Auth (no contraseñas propias).
