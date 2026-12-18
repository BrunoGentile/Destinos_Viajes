# PRODUCT_REQUIREMENTS.md - Destinos y Viajes Marketplace

## Objetivo
Evolucionar el sitio actual hacia un marketplace turístico multiproveedor con reservas, pagos, vendedores freelance, comisiones y suscripciones.

## Perfiles
- Viajero
- Vendedor freelance (con atribución por enlace/cliente)
- Proveedor turístico (gestión propia)
- Administrador plataforma (control total)

## Requisitos MVP
- Catálogo unificado (4 proveedores iniciales)
- Buscador + filtros
- Ficha de producto completa
- Reserva pendiente de confirmación (sin cobrar cupo garantizado)
- Checkout con pago autorizado tras confirmación
- Autenticación + roles
- Atribución vendedor + comisiones
- Paneles diferenciados
- Vigencia/estado ofertas
- Historial/auditoría básico

## Estado actual
Base estática HTML/CSS/JS + Google Sheets/Apps Script. Se agregaron catálogo, detalle, comparador, admin básico. Falta auth real, BD, roles, reservas, pagos, comisiones, suscripciones.

## Bloqueos/Incidencias
- Sin API oficial confirmada de proveedores
- Disponibilidad requiere verificación manual
- Flyers como fuente principal
- Necesario verificar permisos uso fotos/datos/cobro
- Pasarela autorizada pendiente definir
- Autenticación actual básica
- Persistencia compartida limitada
