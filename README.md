# Destinos y Viajes - Comparador de Promociones Turísticas

Transformación de sitio estático a comparador inspirado en Trivago, enfocado a comparar promociones de distintas agencias de viajes (inicialmente Noche y Día Turismo, Pedraza Viajes y Turismo, Meridiano Turismo, Oeste Viajes).

## Estado actual (v1.0)
- Arquitectura estática (HTML/CSS/JS vanilla), compatible con Netlify.
- Catálogo con filtros por mes/año, destino, agencia, transporte, precio, moneda, ordenamiento (fecha, precio, duración, actualización).
- Ficha de detalle por promoción.
- Comparador para 2+ ofertas (sin mezclar monedas/bases).
- WhatsApp con mensaje precompletado (usa wa.me/5491139020871).
- Panel de administración (login simple) para gestionar agencias y promociones.
- Datos almacenados localmente en `data/*.json` (para demo). Recomendado conectar a backend persistente (Apps Script/Supabase).
- La home (`index.html`) usa el mismo catálogo que `catalogo.html`, `detalle.html` y `comparador.html`: `data/promotions.json`. Ya no depende del Web App hardcodeado de Google Sheets.
- Esquema unificado preparado para escalar.

## Estructura
```
├── index.html, index.js (landing; lee data/promotions.json)
├── catalogo.html, css/catalogo.css, js/catalogo.js
├── detalle.html, css/detalle.css, js/detalle.js
├── comparador.html, css/comparador.css, js/comparador.js
├── admin.html, css/admin.css, js/admin.js
├── css/estilo.css (base)
├── data/agencies.json, data/promotions.json, schema.md
├── js/utils.js
├── .env.example
├── js/config.js (URL del Apps Script / rutas locales)
├── js/data-source.js (carga dinámica + fallback local)
└── google-apps-script.gs (Apps Script: Promotions/Agencies/Consultas)
```

## Uso rápido
1. Abrir `index.html` para ver la home con una muestra del catálogo (botón “Ver más promociones”).
2. Abrir `catalogo.html` para ver el catálogo completo.
3. Abrir `comparador.html` para comparar.
4. Abrir `detalle.html?id=<id>` para el detalle de una oferta.
5. Abrir `admin.html` para administrar (puede usar cualquier contraseña para demo).

> Nota: `fetch('data/*.json')` requiere servir por HTTP (por ejemplo Netlify o `npx serve`). Abrir con `file://` puede bloquear la carga por CORS.

## Datos
- `data/agencies.json`: configuración de agencias.
- `data/promotions.json`: promociones. Campo `status`: active|paused|expired|archived. Solo `active` se muestran en home, catálogo, detalle y comparador.
- La home muestra primero 3 ofertas por agencia activa y luego el resto, sin ordenar por precio ni declarar ganadores. Los campos “Consultar” significan que la agencia no publicó ese dato.
- `js/config.js` centraliza la fuente de datos. Si pegás una URL `/exec` de Google Apps Script en `SCRIPT_URL`, home/catálogo/detalle/comparador leen la Sheet en forma dinámica; si está vacío o falla, usan `data/promotions.json` como respaldo.

## WhatsApp
Todas las consultas usan: `https://wa.me/5491139020871`. Mensaje dinámico con datos disponibles. No se inventan campos faltantes.

## Ordenamiento y comparación
- Ordenar por precio: solo compara ítems con misma `currency` y `price_basis`. Ítems incompatibles se muestran agrupados pero el criterio aplica por grupo; esto evita comparar ARS vs USD.
- Comparador muestra moneda/base explícitamente y advierte que no se homogeneizaron importes.

## Panel Admin
- Login local (simple). Permite crear/editar/eliminar agencias y promociones.
- Validaciones básicas: agencia/nombre/destino obligatorios.
- Cambios son locales en memoria. Para persistencia entre dispositivos, conectar a Apps Script (extender `google-apps-script.gs` con CRUD + auth) o Supabase.

## Importación de las 4 agencias
Cobertura actual (solo datos públicos verificables; **no** es cobertura total):

| Agencia | Registros en `data/promotions.json` | Origen usado | Limitación principal |
|---|---:|---|---|
| Noche y Día Turismo | 651 | Los 648 paquetes listados en `sitemap.xml`, más registros previos | Las fichas SPA publican destino/fecha/duración/hotel/transporte/disponibilidad; **no publican precio** en el contenido renderizado |
| Meridiano Turismo | 67 | 6 categorías públicas + registros previos | Precio/servicios solo cuando figuran en la ficha pública |
| Pedraza Viajes y Turismo | 14 | Ofertas visibles en el sitio público | Catálogo completo detrás de SPA sin export público confirmado |
| Oeste Viajes | 15 | `/verano-en-bus` (12 ofertas con precio) + páginas de destino | Las páginas de destino no publican precio/fechas; los endpoints Apps Script del sitio son no documentados y no se usan |

Scripts de apoyo en `scripts/`: `extract_meridiano.cjs`, `merge_all.cjs`, `add_extra.cjs`, `merge_nyd_batch.cjs`, `merge_oeste.cjs`, `import.js`, `import_mejorado.js`.

Recomendación: pedir a cada agencia un feed/CSV/API autorizado o export manual. No se omite CAPTCHA ni se usan credenciales. Los campos faltantes se dejan `null` y se muestran como “Consultar”.

## Despliegue Netlify
1. Subir repo a Git (o drag&drop en Netlify).
2. Build command: ninguno (static). Publish dir: `/` (raíz).
3. (Opcional) variables env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_PROMOTIONS_SCRIPT_URL, VITE_ADMIN_TOKEN.
4. Netlify sirve estáticos; para CRUD persistente usar Apps Script o función serverless/Supabase.

## Roadmap pendiente
- Integrar login real + persistencia (Apps Script CRUD).
- Adaptadores de importación por las 4 agencias con modo “solo verificar”.
- Mejorar filtros (región/provincia, fecha exacta, lugar ascenso, financiación, con descuento verificado).
- Galería múltiple en detalle, SEO (meta tags por ficha), compartir redes.
- Accesibilidad (focus states), estados vacíos/loading mejorados.
- Tests manuales checklist completo.

## Notas
- No se muestran ofertas vencidas (`status != active`).
- No se mezclan monedas. No se declara ganador en comparador.
- Solo se incluye información verificable; campos faltantes se ocultan.