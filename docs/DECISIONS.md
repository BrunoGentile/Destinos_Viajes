# DECISIONS.md

## Decisiones iniciales
- No scraping no autorizado
- Reserva pendiente de confirmación
- Separar comisión vendedor vs ingreso plataforma
- Atribución con vencimiento + sin asignar si ambiguo
- No guardar datos tarjeta
- Server-side validación operaciones críticas
- Arquitectura preparada para APIs futuras
- Documentación como fuente única verdad

## Decisiones de datos/home (2026-12-18)
- La home usa `data/promotions.json`, el mismo catálogo que catálogo/detalle/comparador. Se eliminó la URL hardcodeada de Google Sheets; `CONFIG.SHEETS_URL` queda vacío y es opcional.
- La home muestra primero 3 ofertas por agencia activa, luego el resto en lotes de 12. No aplica orden por precio ni declara ganadores.
- Los meses se normalizan con `numeroMes()` porque el dataset mezcla números y nombres en español.
- Oeste Viajes: se incorporan las 12 ofertas de `/verano-en-bus` porque publican precio y base “por persona”. No se integran los endpoints Apps Script no documentados del sitio.
- Pedraza: no se agregan ofertas nuevas porque la API detectada no devolvió payload verificable dentro de los límites de consulta.
