# PROVIDER_INTEGRATIONS.md

## Proveedores
1. Noche y Día Turismo — https://nocheydiaturismo.com/
2. Pedraza Viajes y Turismo — https://pedraza.com.ar/
3. Meridiano Turismo — https://www.meridianoturismo.com.ar/
4. Oeste Viajes — https://www.oesteviajes.com/

## Estrategia
Orden: API oficial > Feed/Export > CSV/Excel autorizado > Admin carga manual > fuente pública estructurada > scraping solo si explícitamente autorizado (NO asumir).

Reglas:
- No evadir CAPTCHA, login, paywalls ni protecciones anti-bot.
- No inventar precio, moneda, base tarifaria, fecha ni disponibilidad.
- Todo registro lleva `source_url` y `last_verified_at`.
- Si la fuente no declara moneda/base, dejar `null` (no asumir ARS en aéreos de Oeste).
- Comparar precios solo dentro de la misma tupla `(currency, price_basis)`.

## Estado por agencia (verificado 2026-12-18)

### Noche y Día Turismo
- `sitemap.xml` público con 648 URLs de paquetes. Procesadas 648/648.
- Las fichas SPA publican destino, mes/año, fecha ISO, duración, hotel, transporte y disponibilidad.
- **No publican precio** en el HTML renderizado: `price: null`, UI muestra “Consultar”.
- Cobertura: 651 registros en `data/promotions.json` (648 del sitemap + registros previos). No afirmar cobertura total del inventario de la agencia.

### Meridiano Turismo
- 6 categorías públicas + registros previos: 67 promociones.
- Precio/servicios solo se cargan cuando figuran en la ficha pública.
- Sin API/feed confirmado. Adaptador local: `scripts/extract_meridiano.cjs`.

### Pedraza Viajes y Turismo
- `robots.txt` y `sitemap.xml` devuelven HTML del SPA (no son archivos reales).
- Bundle público `https://pedraza.com.ar/assets/index-D7AXlZhX.js` revela base API `https://api.pedrazaviajes.cloud` con rutas `/api/v2/destinos`, `/api/v2/productos/catalogo`, `/api/v2/productos`, `/api/v2/productos-menor-precio`, `/api/v2/carteleras`, `/api/v2/itinerarios/{q}` y `/api/v2/search/destino/...`.
- Campos visibles en el bundle: `id`, `nombre`, `precioWeb`, `monedaSimbolo` y fechas adicionales (“Ver más fechas”).
- **Bloqueado:** las consultas GET a esos endpoints agotaron timeout (120 s) sin payload verificable. No se agregaron registros nuevos.
- Cobertura actual: 14 ofertas visibles en el sitio público. **No** afirmar catálogo completo.
- Próximo paso: revisar solicitudes reales con herramientas del navegador, sin evadir protecciones, y incorporar solo payloads verificables.

### Oeste Viajes
- Google Sites público. Sin `robots.txt` ni `sitemap.xml` (404).
- Página `https://www.oesteviajes.com/verano-en-bus` publica 12 ofertas con destino, duración, hotel y precio.
- La misma página declara: “Tarifas por persona (adultos y niños a partir de 3 años)” y “Gastos administrativos: $20.000 por persona (se abonan al subir al bus)”.
- Se cargaron/actualizaron esas 12 ofertas con `price` numérico, `currency: "ARS"` (símbolo `$` en sitio argentino) y `price_basis: "por persona"`. No se inventaron fechas de salida.
- Páginas de destino (`/paquetes-en-bus/...`) publican itinerario, hotel y régimen, pero no precio ni fecha.
- Existen dos endpoints Apps Script usados por el sitio público (bus y aéreos) con datos estructurados:
  - Bus: 35 paquetes, 247 salidas (239 con disponibilidad > 0).
  - Aéreos: 255 opciones entre nacionales, internacionales y cupos, con `pDoble`/`pTriple`/`pCuad`/`pSingle` como texto y moneda/base **no declaradas**.
- **Decisión:** no integrar esos endpoints automáticamente por ser fuentes no documentadas, sujetas a cambio o restricción de uso. Si se autorizan, usar adaptador con caché y fallback al HTML público; en aéreos mantener `currency: null` y `price_basis: null`.
- Cobertura actual: 15 registros (12 de verano en bus + 3 genéricos previos). No afirmar cobertura total.

## Plan pendiente
- Solicitar a cada agencia export/feed/API autorizado o confirmación por escrito del uso de los endpoints públicos.
- Registrar `source_type` y `source_url` auxiliar cuando se use una fuente secundaria.
- Marcar vencidos con `status: "expired"` y ocultarlos del catálogo público.
- Mantener `last_verified_at` al día y `verified: false` cuando un dato no pudo confirmarse.
