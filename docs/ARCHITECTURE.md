# Destinos y Viajes — Arquitectura Técnica Propuesta (Fase 2)

## 1. Visión general

El sistema migrará de una **aplicación estática (HTML/CSS/JS vanilla)** a una **aplicación full-stack** con backend seguro, base de datos relacional, autenticación con roles y panel de administración centralizado. El objetivo es soportar:

- Múltiples perfiles (viajero, vendedor freelance, proveedor turístico, administrador).
- Catálogo unificado con datos verificados por proveedor.
- Búsqueda y filtros avanzados.
- Flujo completo de reserva y pago con confirmación manual automática.
- Comisiones configurables y suscripciones de vendedores.
- Paneles diferenciados para cada perfil.
- Auditoría de operaciones y persistencia de datos.

---

## 2. Stack tecnológico propuesto

### 2.1 Frontend

| Capa | Tecnología | Justificación |
|------|------------|-------------|
| **Framework** | **Next.js 14 (App Router)** | Renderizado híbrido SSR/SSG/ISR, rutas de API integradas, optimización automática, mejor SEO, compatible con React 18+ y TypeScript. |
| **Lenguaje** | **TypeScript** | Tipado estático, mejor DX, refactor seguro en código grande, valida el modelo de datos contra el schema. |
| **UI** | **Tailwind CSS v3** + componentes shadcn/ui | Mobile-first por diseño, sistema de tokens de diseño, fácil dark mode, componentes reutilizables, menor CSS personalizado que bootstrap. |
| **Estado global** | **Zustand** o **React Query** | Simplicidad para estado local, sincronización con servidor automática, cache automático de queries. |
| **Validación de formularios** | **Zod** | Valida shapes coincidentes con el schema, mensajes de error consistentes, uso compartido entre frontend/backend. |
| **WhatsApp** | `urlWhatsApp` existente (utils.js) reutilizado | Mensajes precompletados consistentes con la versión actual. |
| **Despliegue** | **Vercel** (o Netlify) | Integración nativa con Next.js, despliegues automáticos desde Git, CDN global. |

### 2.2 Backend

| Capa | Tecnología | Justificación |
|------|------------|-------------|
| **Runtime** | **Node.js 20 (LTS)** | Entorno compatible con los scripts de importación existentes (cheerio, node-fetch). |
| **Framework** | **Express.js** o **Hono** | Ligero, minimalista, fácil testing, API routes claras. |
| **Base de datos** | **PostgreSQL** vía **Supabase** (o Neon, PlanetScale) | Base de datos relacional completa, APIs automáticas, autenticación opcional, escalado, backups. Alternativa auto-hospedada si hay restricciones. |
| **ORM** | **Drizzle ORM** o **Prisma** | Tipo-safe, migraciones, intelliSense, carga mínima. Drizzle elegido por ser ORM SQL-first con menos abstracción. |
| **Autenticación** | **Supabase Auth** (Auth UI + JWT) o **next-auth** (v5) | Registro, login, recuperación, providers sociales, sesiones JWT, roles a nivel de política. |
| **Validación backend** | **Zod** (mismo schema que frontend) | Duplicidad cero, mismas reglas en cliente y servidor. |
| **Subidas de archivos** | **Supabase Storage** o **S3** | Imágenes de paquetes, logos, documentos. Políticas RLS por usuario. |
| **Tareas programadas** | **node-cron** o **Supabase Edge Functions** | Actualizaciones periódicas de disponibilidad/precios desde paneles de proveedores. |
| **Despliegue** | **Render**, **Railway** o **Fly.io** | Hosting backend con PostgreSQL incluido o Bring Your Own DB. |

### 2.3 Integraciones

| Integración | Tecnología | Estado |
|-------------|------------|--------|
| **Google Apps Script** | URL de Web App existente (lee Sheets, guarda consultas) | Temporario → migrar a API backend propia. |
| **Pasarela de pago** | Por definir (Mercado Pago, Stripe, Transbank) | Pendiente definirse según acuerdos comerciales. |
| **WhatsApp Business API** | Pendiente evaluar | Para confirmaciones automáticas y seguimiento. |

---

## 3. Flujo de datos propuesto

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENTE (Next.js + TypeScript)              │
│  ┌─────────────┐  API REST/GraphQL  ┌───────────────────────┐ │
│  │ Catálogo    │  ──────────────────▶ │ API Backend (Express) │ │
│  │ Búsqueda    │                       │  └─ PostgreSQL (Supabase)│ │
│  │ Ficha producto│                      │  └─ Supabase Auth       │ │
│  │ Checkout    │                       │  └─ Supabase Storage    │ │
│  └─────────────┘                       └───────────────────────┘ │
│  ─────────────────────▶ │                              │ │
│                       │  ◀─────────────────────  │  │
│  Respuestas JSON      │                              │  │
└─────────────────────────────────────────────────────────────────┘

                         ▲
                         │
              ┌────────────┴────────────┐
              │   PANELES ADMINISTRADOR │
              │  (vendedor/proveedor)   │
              │  ──▶ CRUD, imports,    │
              │           reports       │
              └─────────────────────────┘
```

**Componentes críticos que se ejecutan en backend:**
- Validación de reservas, precios y disponibilidad.
- Cálculo y registro de comisiones.
- Estados de pago y conciliación.
- Subida y servir de imágenes.
- Tareas programadas de sincronización.
- Políticas RLS (Row Level Security) por rol.

---

## 4. Patrones arquitectónicos

### 4.1 API Design

- **RESTful** con recursos claros: `/api/promotions`, `/api/bookings`, `/api/payments`, `/api/commissions`, `/api/users`, `/api/suppliers`.
- **Respuestas estandarizadas**: `{ data, error, meta }` con códigos HTTP apropiados.
- **Filtros y paginación** estandarizados: `?page=1&limit=20&sort=price_asc&filter[destination]=Bariloche`.
- **Versionado** de API bajo `/api/v1/` para futuras iteraciones.

### 4.2 Autenticación y autorización

- **JWTs** firmados por Supabase Auth, enviados en `Authorization: Bearer <token>` header.
- **Políticas RLS** en PostgreSQL por tabla y rol:
  - `users` — cada usuario ve/edita solo sus propias filas.
  - `suppliers` — cada proveedor solo ve/edita sus propios paquetes.
  - `suppliers > agents (vendedores)` — cada vendedor ve sus propias reservas y comisiones.
  - `admin` — acceso total a todo, auditoría.
- **Mínimo privilegio**: los endpoints solo aceptan los campos que esperan; todo lo demás es rechazado con `400`.

### 4.3 Manejo de estados (reservas, pagos, comisiones)

Cada reserva tiene estados explícitos:

```
pending_reservation   →  customer initiates checkout
confirmation_pending  →  admin/agent verifies with supplier
confirmed             →  supplier confirms availability
payment_pending       →  customer starts payment flow
payment_confirmed     →  payment gateway webhook verifies
paid                  →  operation finalized
cancelled             →  any terminal failure/solicitud de cancelación
refunded              →  devolución procesada
```

Cada pago tiene:

```
initiated → processing → confirmed → completed → settled | failed → refund_initiated → refunded
```

### 4.4 Idempotencia

- Cada petición de pago/reserva incluye un `idempotency-key` único.
- El backend rechaza/ignora requests duplicados con mismo key.
- Previene cobros múltiples por reenvío de formularios o reintentos de gateway.

### 4.5 Caché y actualizaciones

- **Datos de catálogo**: cache con TTL corto (5-15 min) en el frontend, revalidación en background.
- **Precios y disponibilidad**: tareas programadas cada hora/día (según proveedor) actualizan la BD. El frontend siempre lee de la BD, no de scraping en tiempo real.
- **ISR (Incremental Static Regeneration)**: páginas de catálogo se regeneran cada N minutos en Next.js.

---

## 5. Arquitectura de seguridad

| Capa | Medidas |
|------|---------|
| **Frontend** | Input validation con Zod, CSP headers, XSS escaping, CSRF tokens en forms. |
| **Backend** | Helmet middleware, rate limiting (por IP/usuario), CORS restrito a dominio propio, input sanitization, parálele queries preparadas (ORM). |
| **Base de datos** | RLS policies por rol, parámetros obligatorios, triggers que registren cambios críticos en tabla `audit_log`. |
| **Pagos** | Nunca exponer secrets en frontend; todas las operaciones críticas pasan por el backend; webhooks del gateway validan signature; idempotency keys obligatorias. |
| **Archivos** | ACL en Supabase Storage: cada usuario solo puede leer/escribir sus propios archivos; antivirus scan en upload. |
| **Sesiones** | JWT con tiempo de vida corto (15-30 min), refresh tokens seguros, logout en ambos lados (frontend + backend). |

---

## 6. Rutas API propuestas (esquema)

```
GET    /api/v1/promotions          — listar (con filtros, paginación)
GET    /api/v1/promotions/:id      — ficha completa
POST   /api/v1/promotions          — admin/create supplier package
PATCH  /api/v1/promotions/:id      — admin/update supplier package
DELETE /api/v1/promotions/:id      — admin/soft delete

GET    /api/v1/suppliers           — listar (admin)
GET    /api/v1/suppliers/:id       — ficha supplier
PATCH  /api/v1/suppliers/:id       — admin/update supplier

GET    /api/v1/users               — listar (admin) / mi propio perfil (user)
PATCH  /api/v1/users/:id           — update perfil

POST   /api/v1/auth/register       — registro viajero/vendedor/supplier
POST   /api/v1/auth/login          — login
POST   /api/v1/auth/logout         — logout
GET    /api/v1/auth/me             — perfil actual

GET    /api/v1/bookings            — listar según rol (mis Reservas / mis operaciones)
POST   /api/v1/bookings            — crear reserva pendiente
GET    /api/v1/bookings/:id        — ficha reserva
PATCH  /api/v1/bookings/:id        — actualizar estado (confirmar, cancelar, reembolsar)

GET    /api/v1/commissions         — listar según rol (mis comisiones / todas - admin)
GET    /api/v1/commissions/summary — resumen por período (admin)

GET    /api/v1/subscriptions       — listar planes (admin) / mis suscripciones (vendedor)
POST   /api/v1/subscriptions       — crear/renovar suscripción (vendedor)
PATCH  /api/v1/subscriptions/:id   — cambiar plan (vendedor/admin)
```

---

## 7. Políticas de Row Level Security (ejemplos)

```sql
-- Tabla promotions: cada proveedor ve solo las suyas
CREATE POLICY "suppliers_own_promotions" ON promotions
  FOR ALL TO suppliers
  USING (supplier_id = current_setting('app.current_supplier_id')::int);

-- Tabla bookings: los vendedores ven solo las suyas; admin ve todas
CREATE POLICY "vendors_own_bookings" ON bookings
  FOR SELECT TO vendors
  USING (vendor_id = current_setting('app.current_vendor_id')::int);

CREATE POLICY "admin_all_bookings" ON bookings
  FOR ALL TO admin
  USING (true);

-- Tabla users: cada quien su propio registro
CREATE POLICY "users_own_profile" ON users
  FOR ALL TO authenticated
  USING (id = auth.uid());
```

---

## 8. Escalabilidad y rendimiento

- **Connection pooling** via `pg` o `supabase pooler`.
- **Read replicas** si el tráfico de catálogo crece mucho (PostgreSQL readonly replicas).
- **Edge caching** en Vercel/Next.js para GETs de catálogo (ISR + revalidador).
- **Lazy loading** de imágenes via `next/image` o `loading="lazy"`.
- **Code splitting** automático de Next.js (solo se carga el JS necesario por página).
- ** métricas** con `console.log` estructurado + integración futura con Vercel Analytics o Plausible.

---

## 9. Migración incremental (plan)

| Fase | Qué se mueve | Retrocompatibilidad |
|------|--------------|----------------------|
| **Fase A** | Solo routes + DB schema + auth básica. Las páginas estáticas actuales siguen funcionando leyendo desde `data/` locales. | Total: el sitio no se rompe. |
| **Fase B** | Migración de `promotions.json` → tabla `promotions` en BD. Los IDs se mantienen, los campos nuevos son opcionales (`nullable`). | Casi total: el frontend consume la API en lugar del JSON estático. |
| **Fase C** | Autenticación real reemplaza el `localStorage` flag. Las páginas admin/catalogue piden token. | Parcial: hasta que todos los usuarios migren, hay modo fallback. |
| **Fase D** | Checkout + pagos integrados. Las páginas de reserva nuevas usan el flujo completo; las antiguas redirigen al nuevo. | Parcial: coexisten flujos viejos/nuevos durante transición. |
| **Fase E** | Panel de vendedor/proveedor completo. Las páginas antiguas de admin desaparecen o redirigen. | Total: único punto de entrada. |

---

## 10. Decisiones Técnicas Notadas

1. **TypeScript en todo el stack**: desde el schema de Zod hasta las políticas RLS. Un solo lenguaje de tipo a través de todas las capas reduce bugs de forma significativa.
2. **Supabase como proveedor "completo"**: auth + BD + storage + edge functions en un solo proveedor acelera el MVP inicial. Si en el futuro hay necesidad de cambiar, los datos están en PostgreSQL estándar y se puede migrar.
3. **Mantenimiento del schema existente**: `data/schema.md` se convierte en la base del modelo Drizzle/Prisma. Los campos nuevos se añaden como migraciones, no se reescribe el esquema.
4. **Sin scraping automático en producción**: las actualizaciones de precios/disponibilidad vienen de paneles de carga manual o integraciones oficiales confirmadas, no de scraping recurrente. Esto evita problemas legales y roturas por cambios en los sitios de los proveedores.
5. **Estados explícitos en lugar de "disponible/sold out"**: el modelo usa estados de ciclo de vida completos (pending → confirmed → paid → cancelled/refunded), lo cual es necesario para la atribución de comisiones y reportes.

---

## 11. Siguientes documentos a generar

1. `docs/DATA_MODEL.md` — modelo relacional detallado con tablas, campos, relaciones, RLS policies.
2. `docs/PROVIDER_INTEGRATIONS.md` — estrategia por cada uno de los 4 proveedores (métodos disponibles, autorizaciones necesarias).
3. `docs/BOOKING_AND_PAYMENTS.md` — flujo completo de reserva + pago + confirmación + estados.
4. `docs/COMMISSIONS_AND_SUBSCRIPTIONS.md` — modelo de comisiones + planes de suscripción + cálculo + reporte.
5. `docs/PRODUCT_REQUIREMENTS.md` — historias de usuario, criterios de aceptación por perfil.
6. `docs/IMPLEMENTATION_ROADMAP.md` — orden de las historias por sprints.
7. `docs/TEST_PLAN.md` — tests unitarios, integración, E2E, checklist de seguridad.

---

## 12. Referencias y decisiones tomadas

- **Por qué Next.js 14 + TypeScript**: el proyecto ya usa JavaScript vanilla; migrar a TS + Next da las mayores ganancias de productividad y mantenibilidad a costo de aprendizaje moderado. El stack actual (cheerio + node-fetch en scripts de importación) se reusa en las API routes de Node del backend.
- **Por qué Supabase**: proveedor "full-stack" con auth + BD + storage en un solo contrato, reduce decisiones de infraestructura para el MVP. El `SPREADSHEET_ID` y `google-apps-script.gs` ya existentes pueden servir como fuente de datos temporal mientras se construyen las integraciones definitivas.
- **Por qué estados explícitos en reservas/pagos**: los requisitos (sección 7) exigen explícitamente "estados explícitos para reserva, pago y confirmación del proveedor, además de controles de idempotencia, conciliación y tratamiento de errores". El modelo de estados es la forma más limpia de satisfacer eso.
- **Por qué mantener esquema existente**: la auditoría (sección 6) identificó que `data/schema.md`, `agencies.json`, `promotions.json` y la lógica de filtros/comparador tienen valor real y pueden reutilizarse. No hay ventaja en empezar desde cero si el modelo ya cubre ~70% de lo necesario.