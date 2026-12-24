export function getConfig(required = []) {
  const cfg = {
    SITE_URL: process.env.SITE_URL || 'https://destinosyviajes.netlify.app',
    SUPABASE_URL: process.env.SUPABASE_URL || '',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    MP_ACCESS_TOKEN: process.env.MP_ACCESS_TOKEN || '',
    MP_WEBHOOK_SECRET: process.env.MP_WEBHOOK_SECRET || '',
    MP_WEBHOOK_URL: process.env.MP_WEBHOOK_URL || '',
    CHECKOUT_HOLD_MINUTES: Number(process.env.CHECKOUT_HOLD_MINUTES || 30),
    CRON_SECRET: process.env.CRON_SECRET || ''
  };

  const missing = required.filter(k => !cfg[k]);
  if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')}`);
  }
  return cfg;
}
