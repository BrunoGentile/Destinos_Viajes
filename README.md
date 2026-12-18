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
- Esquema unificado preparado para escalar.

## Estructura
```
├── index.html, index.js (landing actual)
├── catalogo.html, css/catalogo.css, js/catalogo.js
├── detalle.html, css/detalle.css, js/detalle.js
├── comparador.html, css/comparador.css, js/comparador.js
├── admin.html, css/admin.css, js/admin.js
├── css/estilo.css (base)
├── data/agencies.json, data/promotions.json, schema.md
├── js/utils.js
├── .env.example
└── google-apps-script.gs (existente)
```

## Uso rápido
1. Abrir `catalogo.html` para ver catálogo.
2. Abrir `comparador.html` para comparar.
3. Abrir `detalle.html?id=promo-1` para detalle.
4. Abrir `admin.html` para administrar (puede usar cualquier contraseña para demo).

## Datos
- `data/agencies.json`: configuración de agencias.
- `data/promotions.json`: promociones. Campo `status`: active|paused|expired|archived. Solo `active` se muestran en catálogo público.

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
Limitaciones actuales:
- No hay scraping automático implementado aún. Los listados HTML de cada sitio tienen estructuras distintas y pueden cambiar.
- APIs públicas no detectadas en exploración superficial.
- Recomendado: crear adaptadores por sitio (`js/importers/{agencia}.js`) con selectores, normalización y `last_verified_at`. Solo importar datos verificables. Marcar cobertura como parcial.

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