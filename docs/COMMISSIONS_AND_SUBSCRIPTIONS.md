# COMMISSIONS_AND_SUBSCRIPTIONS.md

## Comisiones
Elementos: seller_commission, platform_fee, provider_commission, net_platform
Estados: pending|approved|paid|reversed
Separar: comisión vendedor vs ingreso plataforma

## Atribución vendedor
- Link identificable con vendedor_id + token/short
- Cookie/attribution con expires_at (configurable)
- lead tracking + eventos
- Conflictos -> no asignar si ambiguo
- Registro completo

## Suscripciones
Planes configurables (límites, features, comisión diferenciada). Estados alta/renovación/vencimiento/cancelación. Sin precios fijos hardcodeados.

## Reglas
- Calcular tras confirmación/pago válido
- Auditables
- Configurables desde admin
- Sin confundir conceptos
