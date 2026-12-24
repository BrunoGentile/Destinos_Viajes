import { getConfig } from './lib/config.js';
import { json } from './lib/http.js';
import { sb, rpc } from './lib/supabase.js';

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, { ok: true });
  if (!['POST', 'GET'].includes(event.httpMethod)) return json(405, { error: 'Método no permitido' });

  try {
    const cfg = getConfig(['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'CRON_SECRET']);
    const recibido = String(event.headers['x-cron-secret'] || event.queryStringParameters?.secret || '');
    if (recibido !== cfg.CRON_SECRET) return json(401, { error: 'No autorizado' });

    const ahora = new Date().toISOString();
    const vencidas = await sb(
      `bookings?select=id,promotion_id,qty&status=eq.pending_payment&cupo_hold_applied=eq.true&hold_expires_at=lt.${encodeURIComponent(ahora)}&limit=200`
    );

    let liberadas = 0;
    for (const b of Array.isArray(vencidas) ? vencidas : []) {
      try {
        await rpc('liberar_cupo', { p_promotion_id: b.promotion_id, p_qty: b.qty });
        await sb(`bookings?id=eq.${encodeURIComponent(b.id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: {
            status: 'expired',
            cupo_hold_applied: false,
            notes: 'Cupo liberado por vencimiento del hold'
          }
        });
        liberadas += 1;
      } catch (error) {
        console.error(`No se pudo expirar ${b.id}:`, error);
      }
    }

    return json(200, { revisadas: (vencidas || []).length, liberadas });
  } catch (error) {
    console.error('expire-holds error:', error);
    return json(500, { error: 'No se pudo ejecutar la limpieza' });
  }
};
