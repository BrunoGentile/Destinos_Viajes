# Esquema de datos unificado

## agencies.json
- id (string) - slug único
- name (string)
- website (string)
- logo (string)
- description (string)
- active (boolean)

## promotions.json
- id (string)
- agency_id (string) - referencia a agencies
- name (string)
- destination (string)
- region (string)
- country (string)
- departure_month (number|string|null) - 1-12 o nombre en español ("Enero"...). Los importadores actuales mezclan ambos formatos; usar `numeroMes()` para filtrar/ordenar.
- departure_year (number)
- departure_date (string) - ISO o formato legible si disponible
- duration_days (number)
- duration_nights (number)
- transport (string) - bus|avion|crucero|otro
- price (number|null) - valor numérico cuando la fuente lo publica; si no, `null` y la UI muestra "Consultar"
- currency (string|null) - ARS|USD|EUR|otra; `null` cuando la fuente no declara moneda (no inferir en aéreos de Oeste)
- price_basis (string|null) - por persona|por pareja|otra; `null` cuando la fuente no declara la base
- taxes_fees_note (string)
- hotel (string)
- meals (string) - desayuno|media pensión|pensión completa|todo incluido
- financing (string)
- accommodation_type (string)
- departure_place (string)
- description (string)
- itinerary (string)
- services_included (string)
- services_not_included (string)
- cancellation_conditions (string)
- availability (string)
- cupo_total (number|null) - Fase 2/Supabase. `null` = no informado ("Consultar")
- cupo_reservado (number) - Fase 2/Supabase. Default 0
- cupo_bloqueado (number) - Fase 2/Supabase. Default 0
- cupo_disponible (number|null) - calculado: `cupo_total - cupo_reservado - cupo_bloqueado` (nunca negativo)
- images (array) - ["url1", "url2"]
- image (string) - portada
- source_url (string) - enlace original
- status (string) - active|paused|expired|archived
- featured (boolean)
- discount_verified (boolean)
- last_verified_at (string) - ISO8601
- created_at (string)
- updated_at (string)
- verified (boolean) - info comprobada

Importante: precios no se comparan entre monedas distintas sin conversión. Para ordenamiento/comparación, agrupar por (currency, price_basis). No inventar datos. Si falta info, ocultar.