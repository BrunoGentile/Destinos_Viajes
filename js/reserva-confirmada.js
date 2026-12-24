import { escaparHTML } from './utils.js';

const params = new URLSearchParams(window.location.search);
const bookingId = String(params.get('booking') || '');
const fallido = params.get('fallido') === '1';
const mensaje = document.getElementById('mensaje');

if (fallido) {
  mensaje.innerHTML = 'El pago no se completó. Tu reserva no fue confirmada. Podés intentar nuevamente desde el catálogo.';
} else if (bookingId) {
  mensaje.innerHTML = `
    <strong>Recibimos tu reserva ${escaparHTML(bookingId)}.</strong><br>
    El estado final se confirma automáticamente cuando Mercado Pago aprueba el pago.
    Mientras tanto, la reserva figura como <strong>pendiente de confirmación</strong>; recién ahí se considera confirmada.
  `;
} else {
  mensaje.textContent = 'No se indicó una reserva. Si realizaste un pago, revisá el correo de confirmación de Mercado Pago.';
}
