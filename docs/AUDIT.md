# Destinos y Viajes — Auditoría del repositorio actual (Fase 0)

**Fecha:** 2026-10-28  
**Estado del repositorio:** rama `master`, commit `43cda28 listo`, con cambios sin commitear.  
**Sitio publicado:** https://destinosyviajes.netlify.app/  
**Autor git:** brunogentile

---

## 1. Resumen ejecutivo

El repositorio contiene una **página web estática (HTML/CSS/JS vanilla)** desplegada en Netlify que funciona como catálogo y comparador de promociones turísticas de cuatro agencias argentinas. No tiene backend propio, no tiene base de datos relacional, no tiene autenticación real, no tiene carrito de compras, no tiene checkout ni pagos, y no gestiona reservas ni comisiones. Es un punto de partida útil para la parte de catálogo, pero no es un marketplace funcional.

La mayor parte de las funcionalidades descritas en los requisitos (perfiles, vendedores, proveedores, checkout, pagos, comisiones, suscripciones) **no existen**. El código actual conserva valor solo como: (a) esquema unificado de datos (`data/schema.md`, `data/promotions.json`), (b) tarjetas de catálogo y comparador frontend, (c) integración base con Google Sheets vía Apps Script, y (d) scripts de importación por scraping.

---

## 2. Inventario de archivos existentes

### 2.1 HTML y páginas públicas

| Archivo | Qué hace | Estado real |
|---------|----------|-------------|
| `index.html` | Landing principal. Carga destinos desde Google Sheets (Apps Script) o muestra datos de respaldo. Formulario de contacto. | Funciona visualmente; la carga de datos depende de `SCRIPT_URL` configurada (está configurada con una URL real de Apps Script). El formulario envía a otra URL de Apps Script en modo `no-cors` (no se puede confirmar entrega). |
| `catalogo.html` | Catálogo de promociones con filtros (mes, año, destino, agencia, transporte, precio, moneda, orden). | Funciona como **estática** leyendo `data/promotions.json`. Los filtros y el ordenamiento funcionan en el frontend. |
| `comparador.html` | Comparador lado a lado de 2-3 ofertas. | Funciona como estática leyendo `data/promotions.json`. Advierte que no homogeneiza monedas. |
| `detalle.html?id=<id>` | Ficha de detalle de una promoción. | Funciona como estática leyendo `data/promotions.json`. |
| `admin.html` | Panel de administración de agencias y promociones. | Funciona solo en memoria local (no persiste). Autenticación es un flag en `localStorage` con cualquier contraseña. |
| `login.html` | Página de inicio de sesión. | **Rota:** apunta a `http://localhost:8090/api/auth` (backend inexistente), referencia `signup.html` (inexistente), usa ruta CSS absoluta `/css/login.css`. No hay registro ni autenticación real. |

### 2.2 JavaScript

| Archivo | Qué hace | Estado real |
|---------|----------|-------------|
| `index.js` | Configuración (`CONFIG`), carga periódica desde Google Sheets cada 60 s, renderizado de tarjetas, formulario de contacto. | Funciona si `SCRIPT_URL` está configurada. Tiene datos de respaldo (`DESTINOS_RESPALDO`). Escapa HTML para evitar XSS básico. |
| `js/catalogo.js` | Carga `data/promotions.json`, aplica filtros y orden, renderiza tarjetas. | Funciona como estática. Ordena precios solo dentro del mismo grupo (moneda + base). |
| `js/comparador.js` | Rellena selects y renderiza comparación de 2-3 promociones. | Funciona como estática. No declara ganador; muestra moneda/base explícitamente. |
| `js/detalle.js` | Lee `?id=` y renderiza ficha completa. | Funciona como estática. Incluye aviso de que la información puede no estar actualizada. |
| `js/admin.js` | CRUD en memoria de agencias y promociones; guarda/lee desde JSON locales solo para lectura. | Funciona visualmente pero **no persiste** cambios entre dispositivos ni sesiones (alerta al usuario). |
| `js/utils.js` | Utilidades compartidas: `escaparHTML`, `formatearPrecio`, `mesNombre`, `urlWhatsApp`. | Funciona. `urlWhatsApp` construye mensajes a `wa.me/5491139020871`. |

### 2.3 CSS

| Archivo | Qué hace | Estado real |
|---------|----------|-------------|
| `css/estilo.css` | Estilos base (reset, header, hero, tarjetas, formularios, footer, media queries). | Funciona. Diseño sencillo, mobile-first básico. |
| `css/catalogo.css`, `css/comparador.css`, `css/detalle.css`, `css/admin.css`, `css/login.css` | Estilos específicos por página. | Presentes. |

### 2.4 Datos

| Archivo | Qué contiene | Estado real |
|---------|--------------|-------------|
| `data/agencies.json` | 4 agencias (noche-y-dia, pedraza, meridiano, oeste-viajes) con `id`, `name`, `website`, `active`. | Coherente con los 4 proveedores autorizados. Logos vacíos. |
| `data/promotions.json` | 14 promociones. La mayoría son **placeholders de scraping** (`imp_*`, `m1-m7`, `o3`, `o4`, `ny1`, `ny2`, `pd1`) sin precio, sin fechas, sin descripción real. Una (`promo-1`) es "de ejemplo, no verificada". Campo `verified: true` en varias aunque no hay verificación real. | **Problema grave de calidad de datos:** no son paquetes comerciales reales listos para vender. Sirven de esqueleto de esquema. |
| `data/schema.md` | Esquema documentado de `agencies.json` y `promotions.json`. | Útil como referencia del esquema unificado inicial. |

### 2.5 Scripts de importación (Node.js)

| Archivo | Qué hace | Estado real |
|---------|------------|-------------|
| `scripts/import.js` | Scraper con cheerio + node-fetch sobre los 4 sitios. Lee home y enlaces con palabras clave, genera `promotions.json`. | Se ejecutó (`import_run.txt`): Noche y Día 0, Pedraza 0, Meridiano 0, Oeste Viajes 2. Muy bajo rendimiento; los selectores no coinciden con las estructuras reales. |
| `scripts/import_mejorado.js` | Versión simplificada del mismo scraper, crawling por rutas adivinadas (`/paquetes/`, `/promociones/`, etc.). | No ejecutado con éxito registrado. |

### 2.6 Configuración e integraciones

| Archivo | Qué contiene | Estado real |
|---------|--------------|-------------|
| `google-apps-script.gs` | Web App de Google Apps Script: lee hoja "Viajes" de un Google Sheet (ID hardcodeado) y devuelve JSON; `doPost` guarda consultas en hoja "Consultas". | Existe y está funcionando como origen de datos de `index.html`. El `SPREADSHEET_ID` está hardcodeado. Acceso "Cualquier persona" (público). |
| `INSTRUCCIONES.md` | Guía paso a paso para conectar Google Sheets → Apps Script → web. | Útil y actualizada respecto al script. |
| `.env.example` | Placeholders de Supabase, Apps Script, token admin, WhatsApp. | No usado por ningún archivo actual. |
| `package.json` | `destinosyviajes-importer`, solo `cheerio` + `node-fetch`, script `import`. | Proyecto Node solo para importación; no es una app web servida. |
| `package-lock.json` | Bloquea cheerio 1.2.0, node-fetch 3.3.2, undici, etc. | Coherente. |
| `node_modules/` | Dependencias instaladas localmente. | No debería commitearse; está en git como `??` (no tracked). |

### 2.7 Otros

- `img/` — carpeta vacía.
- `import.txt`, `import_run.txt`, `install.txt` — registros de ejecución (uno con error de npm, uno con resultado de importación, uno con `npm install`).
- `.vscode/settings.json` — configuración de Live Server (puerto 5501).
- No hay `CLAUDE.md`, no hay `tests/`, no hay CI, no hay backend, no hay despliegue configurado más allá de Netlify estático.

---

## 3. Qué funciona realmente (verificado leyendo el código)

1. **Catálogo público estático**: `catalogo.html` lee `data/promotions.json` y muestra tarjetas con filtros y ordenamiento. Funciona sin servidor.
2. **Comparador de 2-3 ofertas**: `comparador.html` funciona estáticamente y advierte sobre monedas/bases no homogeneizadas.
3. **Ficha de detalle**: `detalle.html?id=...` muestra los campos de una promoción.
4. **Carga desde Google Sheets**: `index.js` + `google-apps-script.gs` leen una hoja de cálculo y renderizan destinos en la landing. Hay fallback si falla.
5. **Consulta por WhatsApp**: todas las páginas enlazan a `wa.me/5491139020871` con mensaje precompletado.
6. **Panel admin visual**: `admin.html` permite crear/editar/eliminar agencias y promociones en memoria de la sesión.
7. **Esquema unificado documentado**: `data/schema.md` define campos que se pueden reutilizar en el modelo de datos del MVP.

---

## 4. Qué es solamente visual (no tiene backend ni persistencia)

1. **Autenticación (`login.html`)**: apunta a `http://localhost:8090/api/auth` que no existe. No hay registro, ni login real, ni tokens JWT, ni roles.
2. **Panel de administración (`admin.html`)**: la "autenticación" es escribir cualquier cosa en `localStorage`; los cambios no se guardan en ningún servidor (solo alerta).
3. **Carrito de compras / reserva**: no existe ninguna pantalla ni lógica de carrito, checkout, reserva o pago.
4. **Perfiles de viajero, vendedor, proveedor**: no existen.
5. **Comisiones y suscripciones**: no existen.
6. **Pagos online**: no existen (no hay pasarela, ni webhook, ni conciliación).
7. **Historial de precios y disponibilidad**: no existe.
8. **Auditoría de operaciones**: no existe.
9. **Tareas programadas**: no existen (solo `setInterval` en el frontend para recargar Google Sheets cada 60 s).

---

## 5. Errores y limitaciones que impiden evolucionar el producto

| # | Limitación | Impacto |
|---|------------|---------|
| 1 | No hay backend ni base de datos relacional. Todo vive en JSON estáticos o en memoria. | No se pueden guardar usuarios, reservas, pagos, comisiones ni paneles de vendedor/proveedor. |
| 2 | No hay autenticación ni control de roles. `login.html` apunta a un localhost inexistente; el admin usa `localStorage` con cualquier contraseña. | Imposible separar viajero/vendedor/proveedor/admin ni proteger datos. |
| 3 | No hay checkout, carrito, reserva ni pago. | No se cumple el objetivo comercial de "reservar y pagar desde la plataforma". |
| 4 | Los datos de `promotions.json` no son paquetes reales: la mayoría son títulos de sección de scraping sin precio, fecha ni descripción. Campo `verified: true` sin verificación real. | No se puede publicar ni vender nada con estos datos; riesgo de mostrar información falsa como disponible. |
| 5 | Los scripts de importación hacen **scraping no autorizado confirmado** sobre los 4 sitios, con selectores genéricos que casi no coinciden (resultado real: 2 de muchos enlaces). | Riesgo legal y de términos de servicio. No hay API oficial ni feed confirmado. |
| 6 | `login.html` referencia `signup.html` que no existe y usa ruta absoluta `/css/login.css`. | Enlace roto y estilo posiblemente incorrecto. |
| 7 | No hay validación de entrada en servidor, ni protección de endpoints, ni CSRF, ni rate limiting. | Superficie de ataque grande una vez se agregue backend. |
| 8 | No hay manejo de estados de reserva/pago/confirmación del proveedor, ni idempotencia, ni conciliación. | Imposible operar pagos de forma segura. |
| 9 | `node_modules/` está en el repositorio (no ignorado por git en la práctica, aparece como `??`). | Ruido en el repositorio. |
| 10 | No hay tests, ni CI, ni entornos separados (dev/test/prod). | No hay forma de verificar cambios antes de publicar. |

---

## 6. Código que conviene mantener

1. **`data/schema.md`** — el esquema unificado (agencias + promociones) es una base sólida para el modelo de datos del MVP, aunque deberá extenderse (usuarios, roles, reservas, pagos, comisiones, suscripciones).
2. **`js/utils.js`** — `escaparHTML`, `formatearPrecio`, `mesNombre`, `urlWhatsApp` son utilidades reutilizables.
3. **`catalogo.html` + `js/catalogo.js`** — la lógica de filtros y orden por grupo (moneda + base) es correcta y debe reutilizarse en el buscador del MVP.
4. **`comparador.html` + `js/comparador.js`** — la comparación lado a lado con aviso de moneda/base es directamente reutilizable.
5. **`detalle.html` + `js/detalle.js`** — la ficha de producto es un buen punto de partida para la ficha completa del MVP.
6. **`google-apps-script.gs` + `INSTRUCCIONES.md`** — útil como origen de datos temporal o para importación manual mientras no haya API oficial. Puede seguir sirviendo para el catálogo de lectura.
7. **Diseño visual base** (`css/estilo.css`, colores negro/naranja `#ff6600`, logo "Destinos Y VIAJES") — mantener la marca.

---

## 7. Componentes que deben reemplazarse y por qué

| Componente actual | Por qué reemplazar | Qué poner en su lugar |
|-------------------|-------------------|-----------------------|
| `login.html` (localhost:8090 inexistente) | No hay backend de auth; enlace roto a `signup.html` | Backend de autenticación (Supabase Auth o propio) con registro, login, roles, JWT, recuperación de contraseña. |
| `admin.html` (localStorage, sin persistencia) | No es un panel real ni seguro | Panel de administración web con backend, RBAC, auditoría. |
| `data/promotions.json` estático | No es fuente de verdad para un marketplace; datos no verificados | Base de datos relacional (PostgreSQL/Supabase) con tablas de productos, precios, disponibilidad, historial. |
| Scripts de scraping no autorizado | Riesgo legal; casi no funcionan | Administración centralizada de carga manual + importación CSV/Excel autorizada; adaptadores oficiales solo si los proveedores los habilitan. |
| `index.js` carga cada 60 s desde Sheets público | Origen de datos frágil y público | API backend segura con autenticación y caché. |
| Ningún checkout/carrito | Ausente totalmente | Flujo de reserva + checkout + pasarela autorizada + webhooks + estados de pago. |

---

## 8. Riesgos de seguridad identificados

1. **Contraseñas en texto plano / sin backend de auth**: `login.html` no existe realmente como auth; `admin.js` guarda un flag `true` en `localStorage`. No hay hash de contraseñas.
2. **Google Apps Script con acceso "Cualquier persona"**: el Web App de `index.js` es público; cualquiera con la URL puede leer la hoja. El `SPREADSHEET_ID` está expuesto en el script (aunque el script no está en el frontend, sí está en el repo).
3. **Claves expuestas en el repositorio**: `google-apps-script.gs` tiene `SPREADSHEET_ID` hardcodeado; `index.js` expone las dos URLs de Apps Script. No hay claves privadas de pago, pero sí identificadores de integración.
4. **Formulario de contacto en modo `no-cors`**: no se puede confirmar que se entregó; no hay validación de servidor.
5. **Scraping de sitios de terceros sin autorización confirmada**: posible violación de términos de servicio y leyes locales.
6. **No hay CSP, ni validación de entrada en servidor, ni protección CSRF/rate limiting**: una vez se añada backend, los endpoints quedarán expuestos.
7. **Campo `verified: true` en datos no verificados**: genera falsa confianza en el usuario.

---

## 9. Camino de migración para preservar el trabajo realizado

El trabajo actual no debe tirarse; debe migrarse capa por capa:

1. **Conservar y extender el esquema** de `data/schema.md` como base del modelo de datos relacional (Fase 2: `docs/DATA_MODEL.md`).
2. **Migrar `agencies.json`** a tabla `agencias/proveedores` en la BD.
3. **Migrar `promotions.json`** a tabla `paquetes/productos`, pero marcando los registros actuales como `borrador` / `no_verificado` hasta que un administrador los valide contra los flyers autorizados. No borrarlos (sirven de esqueleto).
4. **Conservar la lógica de filtros y orden** de `js/catalogo.js` y reimplementarla en el backend o en el frontend consumiendo una API segura.
5. **Conservar el diseño de marca** (colores, logo, tipografía) para el rediseño mobile-first.
6. **Conservar `google-apps-script.gs`** como origen temporal de importación manual de datos mientras se construye el panel de administración centralizado (Fase 3).
7. **Eliminar/reemplazar `login.html` y `admin.html`** por un stack de autenticación y administración real.

---

## 10. Conclusión de la auditoría

El proyecto actual es un **catálogo estático funcional pero incompleto**. Sirve como base de diseño, esquema de datos y lógica de búsqueda/comparación, pero **no es un marketplace**: no tiene usuarios, roles, reservas, pagos, comisiones ni backend. Los datos existentes no son paquetes verificados para la venta, y los scripts de importación hacen scraping no autorizado con bajo rendimiento.

**Recomendación:** partir del esquema y la lógica de catálogo existentes, pero construir el MVP sobre una arquitectura con backend (API segura + base de datos relacional), autenticación con roles, y un panel de administración centralizado. La documentación de fases siguientes (Arquitectura, Modelo de Datos, Integraciones, Flujo de Compra, Comisiones, Hoja de Ruta) detalla cómo hacerlo.

---

## 11. Siguientes pasos (según el plan del proyecto)

1. `docs/ARCHITECTURE.md` — arquitectura técnica propuesta.
2. `docs/DATA_MODEL.md` — modelo de datos relacional.
3. `docs/PROVIDER_INTEGRATIONS.md` — estrategia de integración por proveedor.
4. `docs/BOOKING_AND_PAYMENTS.md` — flujo completo de reserva y pago.
5. `docs/COMMISSIONS_AND_SUBSCRIPTIONS.md` — modelo de comisiones y suscripciones.
6. `docs/PRODUCT_REQUIREMENTS.md` — historias de usuario y criterios de aceptación.
7. `docs/IMPLEMENTATION_ROADMAP.md` — hoja de ruta del MVP.
8. `docs/TEST_PLAN.md` — plan de pruebas.
9. `docs/DECISIONS.md` — registro de decisiones técnicas.
