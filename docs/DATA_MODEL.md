# Destinos y Viajes — Modelo de Datos Relacional (Fase 2)

Este documento extiende el esquema actual en `data/schema.md` con las tablas necesarias para el MVP: usuarios con roles, vendedores, proveedores, reservas, pagos, comisiones, suscripciones y auditoría. Todas las tablas llevan campos de auditoría (`created_at`, `updated_at`, `created_by`, `updated_by`) salvo que se indique lo contrario.

Convención de nombres: tablas en plural, snake_case, claves primarias `id` (UUID o BIGSERIAL), claves foráneas `*_id`.

---

## 0. Tablas existentes (mantenidas y extendidas)

Las tablas `agencies` y `promotions` corresponden al esquema actual en `data/schema.md`. Se conservan sus campos, con extensiones mínimas para soporte de roles y verificación.

### 0.1 `agencies` (proveedores de la plataforma)

Campos: `id`, `name`, `slug`, `website`, `logo_url`, `description`, `active`, `verified`, `commission_rate_default`, `terms_accepted_at`, `created_at`, `updated_at`.

- `slug` es el identificador público (ej. `noche-y-dia`).
- `commission_rate_default` guarda la comisión por defecto de la plataforma sobre ventas de este proveedor (ajustable por admin).
- `verified` indica que el administrador verificó la identidad legal del proveedor.

### 0.2 `promotions` (paquetes publicables)

Campos del esquema actual, más:
- `supplier_id` → FK a `users` (proveedor autorizado que sube este producto).
- `verification_status`: `unverified | pending_verification | verified | rejected`.
- `price_verified_at`: cuándo se verificó por última vez el precio y disponibilidad.
- `deleted_at`: soft delete.
- `metadata` (JSONB): campos extras del proveedor no cubiertos por el schema base.

> Los registros actuales de `promotions.json` deben migrarse con `verification_status = 'unverified'` hasta que un admin los apruebe.

---

## 1. Usuarios y roles

### 1.1 `users` (usuarios de la plataforma)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| email | VARCHAR(255) | NO | único |
| password_hash | VARCHAR(255) | NO | hash bcrypt/argon2 |
| full_name | VARCHAR(255) | NO |
| phone | VARCHAR(50) | SÍ |
| role | VARCHAR(30) | NO | `traveler | vendor | supplier | admin` |
| status | VARCHAR(30) | NO | `active | suspended | pending_verification` |
| email_verified_at | TIMESTAMPTZ | SÍ |
| last_login_at | TIMESTAMPTZ | SÍ |
| created_at | TIMESTAMPTZ | NO | default now() |
| updated_at | TIMESTAMPTZ | NO |

Índices únicos: `email`.

**RLS:** cada usuario puede leer/escribir solo su propia fila (`auth.uid() = id`); `admin` y `supplier` (solo lectura sobre sus datos de vendedor asociado) pueden leer más.

### 1.2 `user_profiles` (datos adicionales por rol)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| user_id | UUID | NO | FK → users.id, PK |
| document_type | VARCHAR(20) | SÍ | `dni | cuit | cuil | passport` |
| document_number | VARCHAR(50) | SÍ |
| address | TEXT | SÍ |
| city | VARCHAR(100) | SÍ |
| province | VARCHAR(100) | SÍ |
| postal_code | VARCHAR(20) | SÍ |
| country | VARCHAR(2) | SÍ | default `AR` |
| birth_date | DATE | SÍ |
| avatar_url | TEXT | SÍ |
| bio | TEXT | SÍ | para vendedores/proveedores |
| created_at, updated_at | TIMESTAMPTZ | NO |

---

## 2. Vendedores freelance

### 2.1 `vendors` (perfil comercial del vendedor)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| user_id | UUID | NO | FK → users.id |
| slug | VARCHAR(100) | NO | único, público para links de atribución (`vendors/pepito`) |
| commercial_name | VARCHAR(255) | SÍ | nombre comercial del vendedor |
| bio | TEXT | SÍ |
| commission_rate | DECIMAL(5,4) | SÍ | % sobre ventas propias del vendedor (overrides del plan) |
| subscription_plan_id | UUID | SÍ | FK → subscription_plans.id |
| subscription_status | VARCHAR(30) | NO | `none | active | expired | cancelled | past_due` |
| subscription_ends_at | TIMESTAMPTZ | SÍ |
| operations_limit | INTEGER | SÍ | tope de operaciones del plan (null = ilimitado) |
| created_at, updated_at | TIMESTAMPTZ | NO |

**RLS:** cada vendedor lee/escribe solo su propia fila; admin lee/escribe todo.

### 2.2 `vendor_links` (enlaces identificables para captar clientes)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| vendor_id | UUID | NO | FK → vendors.id |
| code | VARCHAR(20) | NO | único, corto (`ABCD12`) para URLs tipo `/r/ABCD12` |
| clicks_count | INTEGER | NO | default 0 |
| created_at | TIMESTAMPTZ | NO |

**Atribución:** cuando un viajero llega con `?ref=ABCD12` o `/r/ABCD12`, se registra un evento en `attribution_events` y se asocia la reserva posterior (según ventana configurable).

---

## 3. Proveedores turísticos

### 3.1 `suppliers` (perfil de empresa proveedora)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| user_id | UUID | NO | FK → users.id (rol `supplier`) |
| agency_id | UUID | SÍ | FK → agencies.id (vinculado a la agencia oficial) |
| legal_name | VARCHAR(255) | NO | razón social |
| trade_name | VARCHAR(255) | NO | nombre de fantasía |
| cuit | VARCHAR(20) | NO | CUIT de la empresa |
| website | VARCHAR(255) | SÍ |
| contact_email | VARCHAR(255) | NO |
| contact_phone | VARCHAR(50) | NO |
| status | VARCHAR(30) | NO | `pending | approved | suspended | rejected` |
| admin_notes | TEXT | SÍ |
| created_at, updated_at | TIMESTAMPTZ | NO |

### 3.2 `supplier_users` (usuarios autorizados de un proveedor)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| supplier_id | UUID | NO | FK → suppliers.id |
| user_id | UUID | NO | FK → users.id |
| role | VARCHAR(30) | NO | `editor | viewer | manager` |
| created_at | TIMESTAMPTZ | NO |

Un proveedor nunca accede a datos de otro proveedor (RLS por `supplier_id`).

---

## 4. Catálogo y disponibilidad

### 4.1 `promotion_histories` (historial de modificaciones de precios/condiciones)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| promotion_id | UUID | NO | FK → promotions.id |
| field_changed | VARCHAR(100) | NO | `price | availability | dates | conditions` |
| old_value | JSONB | SÍ |
| new_value | JSONB | SÍ |
| changed_by | UUID | NO | FK → users.id |
| changed_at | TIMESTAMPTZ | NO | default now() |

Permite auditoría de quién cambió qué precio y cuándo.

### 4.2 `departures` (fechas y cupos de salida de un paquete)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| promotion_id | UUID | NO | FK → promotions.id |
| departure_date | DATE | NO |
| price | DECIMAL(12,2) | NO | precio para esta salida (puede diferir del base) |
| currency | CHAR(3) | NO | default `ARS` |
| seats_total | INTEGER | NO | cupo total |
| seats_available | INTEGER | NO | cupo restante |
| status | VARCHAR(30) | NO | `available | limited | sold_out | suspended` |
| price_verified_at | TIMESTAMPTZ | SÍ | última vez que se verificó precio + disponibilidad con el proveedor |
| created_at, updated_at | TIMESTAMPTZ | NO |

Índice compuesto: `(promotion_id, departure_date)`.

### 4.3 `promotion_images` (imágenes autorizadas de paquetes)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| promotion_id | UUID | NO | FK → promotions.id |
| url | TEXT | NO | URL en Supabase Storage |
| alt_text | VARCHAR(255) | SÍ |
| is_cover | BOOLEAN | NO | default false |
| sort_order | INTEGER | NO | default 0 |
| uploaded_at | TIMESTAMPTZ | NO |

---

## 5. Atribución de comisiones (reglas de atribución)

### 5.1 `attribution_rules` (reglas globales de atribución)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| name | VARCHAR(100) | NO | `first_click | last_click | linear` |
| attribution_window_days | INTEGER | NO | días de validez del cookie/link (configurable) |
| active | BOOLEAN | NO | default true |
| created_at, updated_at | TIMESTAMPTZ | NO |

### 5.2 `attribution_events` (registro de eventos de atribución)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| vendor_id | UUID | NO | FK → vendors.id (vendedor que captó al cliente) |
| visitor_id | VARCHAR(64) | NO | hash anónimo del visitante (no PII) |
| link_code | VARCHAR(20) | SÍ | FK lógica a vendor_links.code |
| event_type | VARCHAR(30) | NO | `click | registration | booking_start | booking_complete` |
| promotion_id | UUID | SÍ | FK → promotions.id |
| source_url | TEXT | SÍ | URL de origen del clic |
| created_at | TIMESTAMPTZ | NO |

Índices: `(vendor_id, created_at)`, `(visitor_id)`, `(link_code)`.

### 5.3 `attribution_assignments` (resolución de conflicto de atribución por reserva)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| booking_id | UUID | NO | FK → bookings.id |
| vendor_id | UUID | NO | FK → vendors.id |
| attributed_at | TIMESTAMPTZ | NO |
| rule_used | VARCHAR(100) | NO | nombre de la regla aplicada |
| notes | TEXT | SÍ |

Una reserva se le asigna a un solo vendedor. Si hay varios candidatos, aplica la regla activa y se registra la decisión aquí para auditoría.

---

## 6. Reservas y pagos

### 6.1 `bookings` (reservas / operaciones)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| booking_code | VARCHAR(20) | NO | único, legible (`DYV-20261028-ABCD`) |
| traveler_id | UUID | NO | FK → users.id (rol `traveler`) |
| vendor_id | UUID | SÍ | FK → vendors.id (vendedor que originó la venta) |
| promotion_id | UUID | NO | FK → promotions.id |
| departure_id | UUID | SÍ | FK → departures.id |
| passengers | INTEGER | NO | cantidad de pasajeros |
| price_subtotal | DECIMAL(12,2) | NO | suma de precios base |
| taxes_fees | DECIMAL(12,2) | NO | default 0 |
| total_amount | DECIMAL(12,2) | NO | precio final a pagar |
| currency | CHAR(3) | NO |
| booking_status | VARCHAR(30) | NO | `pending_reservation | confirmation_pending | confirmed | payment_pending | payment_confirmed | paid | cancelled | refunded | failed` |
| payment_status | VARCHAR(30) | NO | `initiated | processing | confirmed | completed | settled | failed | refund_initiated | refunded` |
| supplier_confirmed_at | TIMESTAMPTZ | SÍ | cuándo el proveedor/admin confirmó disponibilidad |
| payment_confirmed_at | TIMESTAMPTZ | SÍ | cuándo el gateway confirmó el pago |
| idempotency_key | VARCHAR(100) | NO | único, evita duplicados de pago |
| attribution_rule_used | VARCHAR(100) | SÍ |
| notes | TEXT | SÍ |
| created_at, updated_at | TIMESTAMPTZ | NO |

Índices: `(traveler_id)`, `(vendor_id)`, `(promotion_id)`, `(booking_status)`, `(payment_status)`, `(idempotency_key)`.

### 6.2 `booking_travelers` (datos de los viajeros)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| booking_id | UUID | NO | FK → bookings.id |
| full_name | VARCHAR(255) | NO |
| document_type | VARCHAR(20) | SÍ |
| document_number | VARCHAR(50) | SÍ |
| birth_date | DATE | SÍ |
| email | VARCHAR(255) | SÍ |
| phone | VARCHAR(50) | SÍ |
| is_primary | BOOLEAN | NO | default false (viajero titular) |

### 6.3 `payments` (transacciones de pago)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| booking_id | UUID | NO | FK → bookings.id |
| gateway | VARCHAR(30) | NO | `mercadopago | stripe | transbank | manual` |
| gateway_payment_id | VARCHAR(100) | SÍ | id externo de la pasarela |
| amount | DECIMAL(12,2) | NO |
| currency | CHAR(3) | NO |
| status | VARCHAR(30) | NO | `initiated | processing | confirmed | completed | settled | failed | refund_initiated | refunded` |
| payment_method | VARCHAR(50) | SÍ | `credit_card | debit_card | cash | transfer | wallet` |
| installments | INTEGER | SÍ | cuotas si aplica |
| gateway_fee | DECIMAL(10,2) | SÍ | costo del procesamiento |
| net_amount | DECIMAL(12,2) | SÍ | amount - gateway_fee |
| raw_response | JSONB | SÍ | respuesta completa del webhook (no PII de tarjeta) |
| paid_at | TIMESTAMPTZ | SÍ |
| created_at, updated_at | TIMESTAMPTZ | NO |

**Seguridad:** nunca se almacenan números de tarjeta completos, CVV ni fechas de vencimiento. `raw_response` puede contener `last4` y token de la pasarela, pero nunca PAN completo.

Índice: `(booking_id)`, `(gateway_payment_id)`.

### 6.4 `refunds` (devoluciones)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| payment_id | UUID | NO | FK → payments.id |
| booking_id | UUID | NO | FK → bookings.id |
| amount | DECIMAL(12,2) | NO |
| reason | VARCHAR(100) | NO | `customer_request | supplier_cancel | force_majeure | duplicate` |
| status | VARCHAR(30) | NO | `requested | approved | processed | rejected` |
| processed_by | UUID | SÍ | FK → users.id (admin) |
| processed_at | TIMESTAMPTZ | SÍ |
| created_at | TIMESTAMPTZ | NO |

---

## 7. Comisiones y liquidaciones

### 7.1 `commissions` (comisiones por operación)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| booking_id | UUID | NO | FK → bookings.id |
| vendor_id | UUID | SÍ | FK → vendors.id (vendedor que recibe comisión) |
| supplier_commission | DECIMAL(12,2) | NO | % o monto que reconoce el proveedor al vendedor |
| platform_fee | DECIMAL(12,2) | NO | tarifa de la plataforma |
| gross_platform_income | DECIMAL(12,2) | NO | ingreso bruto de la plataforma |
| payment_processing_cost | DECIMAL(10,2) | NO | gasto del procesador de pagos |
| net_platform_income | DECIMAL(12,2) | NO | bruto - procesamiento |
| vendor_net_payable | DECIMAL(12,2) | NO | monto neto liquidable al vendedor |
| status | VARCHAR(30) | NO | `pending | confirmed | paid | disputed | cancelled` |
| calculated_at | TIMESTAMPTZ | NO |
| paid_at | TIMESTAMPTZ | SÍ |
| notes | TEXT | SÍ |

Índices: `(vendor_id, status)`, `(booking_id)`.

> La comisión reconocida por el proveedor al vendedor y la tarifa de la plataforma son conceptos distintos. Ambos se registran por separado para ser auditables.

### 7.2 `settlements` (liquidaciones a vendedores/proveedores)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| vendor_id | UUID | SÍ | FK → vendors.id |
| supplier_id | UUID | SÍ | FK → suppliers.id |
| period_from | DATE | NO |
| period_to | DATE | NO |
| total_commissions | DECIMAL(12,2) | NO |
| total_platform_fees | DECIMAL(12,2) | NO |
| net_payable | DECIMAL(12,2) | NO |
| status | VARCHAR(30) | NO | `draft | paid | cancelled` |
| paid_at | TIMESTAMPTZ | SÍ |
| reference | VARCHAR(100) | SÍ | referencia de transferencia |
| created_at | TIMESTAMPTZ | NO |

---

## 8. Suscripciones de vendedores

### 8.1 `subscription_plans` (planes configurables por admin)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| name | VARCHAR(100) | NO | `Básico | Profesional | Ilimitado` |
| description | TEXT | SÍ |
| price_monthly | DECIMAL(10,2) | NO |
| price_yearly | DECIMAL(10,2) | SÍ |
| operations_limit | INTEGER | SÍ | null = ilimitado |
| commission_rate_bonus | DECIMAL(5,4) | SÍ | % diferenciado si aplica |
| features | JSONB | SÍ | lista de features habilitadas |
| active | BOOLEAN | NO | default true |
| created_at, updated_at | TIMESTAMPTZ | NO |

### 8.2 `vendor_subscriptions` (suscripciones activas)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| vendor_id | UUID | NO | FK → vendors.id |
| plan_id | UUID | NO | FK → subscription_plans.id |
| status | VARCHAR(30) | NO | `active | expired | cancelled | past_due` |
| started_at | TIMESTAMPTZ | NO |
| ends_at | TIMESTAMPTZ | NO |
| auto_renew | BOOLEAN | NO | default true |
| payment_id | UUID | SÍ | FK → payments.id (último pago de suscripción) |
| created_at, updated_at | TIMESTAMPTZ | NO |

---

## 9. Auditoría y seguridad

### 9.1 `audit_log` (registro de operaciones críticas)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| actor_user_id | UUID | SÍ | FK → users.id (quien ejecutó la acción) |
| action | VARCHAR(100) | NO | `create_booking | confirm_payment | update_promotion | suspend_user | ...` |
| entity_type | VARCHAR(50) | NO | `booking | promotion | user | payment | commission` |
| entity_id | UUID | SÍ |
| old_values | JSONB | SÍ |
| new_values | JSONB | SÍ |
| ip_address | INET | SÍ |
| user_agent | TEXT | SÍ |
| created_at | TIMESTAMPTZ | NO |

Índices: `(actor_user_id, created_at)`, `(entity_type, entity_id)`, `(action, created_at)`.

### 9.2 `failed_login_attempts` (protección contra fuerza bruta)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| id | UUID | NO | PK |
| email | VARCHAR(255) | NO |
| ip_address | INET | NO |
| attempts | INTEGER | NO | default 1 |
| locked_until | TIMESTAMPTZ | SÍ |
| created_at, updated_at | TIMESTAMPTZ | NO |

---

## 10. Relaciones clave (resumen)

```
users 1 ── N bookings (traveler_id)
users 1 ── N bookings (vendor_id)   ← atribución del vendedor
users 1 ── N promotions (supplier_id)
users 1 ── N vendors (user_id)
users 1 ── N supplier_users (user_id)

agencies 1 ── N promotions (agency_id)
agencies 1 ── N suppliers (agency_id)

vendors 1 ── N vendor_links
vendors 1 ── N attribution_events (vendor_id)
vendors 1 ── N bookings (vendor_id)
vendors 1 ── N commissions (vendor_id)
vendors 1 ── N vendor_subscriptions

promotions 1 ── N departures
promotions 1 ── N promotion_images
promotions 1 ── N promotion_histories
promotions 1 ── N bookings
promotions 1 ── N attribution_events (promotion_id)

bookings 1 ── N booking_travelers
bookings 1 ── N payments
bookings 1 ── N commissions
bookings 1 ── N refunds

payments 1 ── N refunds
```

---

## 11. Políticas de Row Level Security (ejemplos SQL)

```sql
-- Cada usuario solo gestiona su propio perfil
CREATE POLICY users_own ON users
  FOR ALL TO authenticated
  USING (auth.uid() = id);

-- Cada vendedor ve solo sus propias reservas y comisiones
CREATE POLICY vendors_own_bookings ON bookings
  FOR SELECT TO authenticated
  USING (vendor_id IS NOT NULL AND vendor_id = (
    SELECT id FROM vendors WHERE user_id = auth.uid() LIMIT 1
  ));

-- Cada proveedor ve solo sus propias promociones
CREATE POLICY suppliers_own_promotions ON promotions
  FOR ALL TO authenticated
  USING (supplier_id = (
    SELECT id FROM suppliers WHERE user_id = auth.uid() LIMIT 1
  ));

-- Admin ve todo
CREATE POLICY admin_all ON bookings FOR ALL TO authenticated
  USING (exists (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));
```

---

## 12. Notas de migración desde el esquema actual

- `data/promotions.json` → tabla `promotions` con `verification_status = 'unverified'`.
- `data/agencies.json` → tabla `agencies` (campos mantenidos, añadir `slug`, `verified`, `commission_rate_default`).
- Los campos `verified`, `discount_verified` de `promotions.json` se conservan como referencia pero no se usan para lógica de negocio crítica hasta ser verificados por un admin.
- Los IDs actuales (`promo-1`, `m1`, `imp_*`) se conservan como `external_id` o se mapean en una tabla de migración para no perder trazabilidad.

---

## 13. Siguiente documento

`docs/PROVIDER_INTEGRATIONS.md` — estrategia de integración para cada uno de los 4 proveedores, orden de preferencia (API oficial, feed, exportación, CSV, carga manual) y qué autorización requiere cada método.