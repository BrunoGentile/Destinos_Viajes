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

## Decisiones Fase 2 (2026-12-19)
- Los cupos se guardan en Supabase, no en el frontend: `cupo_total`, `cupo_reservado`, `cupo_bloqueado` y `cupo_disponible` calculado.
- `cupo_total = null` significa “Consultar”: nunca se muestra un número inventado.
- RLS por `agency_id`: la agencia solo gestiona sus promociones; el admin gestiona todas.
- Trigger impide que una agencia auto-destacar o auto-verificar promociones (`featured`, `discount_verified`, `verified`).
- Toda creación/edición/borrado queda registrado en `promotion_audit` (solo lectura admin).
- Todavía no hay Checkout Pro ni descuento automático de cupo: eso es Fase 3.

## Decisiones Fase 3 (2026-12-19)
- Checkout Pro para comprador invitado: no requiere login.
- El frontend envía solo `promotion_id + qty + datos de contacto`; precio y moneda salen de Supabase.
- Se reserva cupo antes de generar la preferencia y se libera si el pago falla, vence o se cancela.
- Toda reserva nace `pending_payment`; solo el webhook aprobado la pasa a `paid`.
- El webhook reconsulta `/payments/{id}` antes de confirmar (reconciliación).
- Idempotencia: `request_key` en checkout y `event_key` en `payment_events`.
- Reembolsos/contracargos van a `manual_review` (requieren revisión humana).
