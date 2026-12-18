# BOOKING_AND_PAYMENTS.md

## Flujo
1. Seleccionar paquete + salida
2. Verificar vigencia/precio
3. Datos pasajero
4. Solicitud reserva (pending_confirmation)
5. Confirmación manual/automática disponibilidad
6. Habilitar checkout
7. Pago vía pasarela autorizada
8. Webhook verifica pago (idempotente)
9. Actualizar booking/payment/comisiones
10. Notificaciones

## Estados
booking: requested|pending_confirmation|confirmed|payment_pending|paid|rejected|cancelled|refunded
payment: pending|authorized|approved|rejected|refunded|cancelled

## Reglas
- NO cobrar cupo garantizado sin confirmación
- Reserva pendiente de confirmación por defecto
- Pago solo tras confirmed
- Idempotency-Key
- Conciliación con webhook
- No guardar PAN
- Logs de auditoría
- Manejo reembolsos
