# PROVIDER_INTEGRATIONS.md

## Proveedores
1. nocheydiaturismo.com
2. pedraza.com.ar
3. meridianoturismo.com.ar
4. oesteviajes.com

## Estrategia
Orden: API oficial > Feed/Export > CSV/Excel autorizado > Admin carga manual > Scraping solo si explícitamente autorizado (NO asumir).

## Estado conocido
- Sin APIs/feeds confirmados públicamente
- Mayor fuente: flyers + consulta web manual
- Spas (Noche/Día, Pedraza) cargan JS
- Sitios PHP (Meridiano) con listados
- Oeste con secciones

## Plan
- Inventario permisos por proveedor (contacto comercial)
- Si sin autorización -> cargar desde panel admin con source_url/origen/fecha consulta/verificación
- Estructura adaptadores preparada para futura API
- Marcar verified_at, status, ocultar vencidos
- No usar scraping no autorizado
- Respetar robots/ToS
