export const DATA_CONFIG = {
  // Pegá aquí la URL /exec de tu Google Apps Script para cargar promociones y agencias en forma dinámica.
  // Ejemplo: 'https://script.google.com/macros/s/TU_DEPLOY_ID/exec'
  // Si queda vacío, el sitio usa los archivos locales data/promotions.json y data/agencies.json.
  SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwbu8UFtI2Zok1be2h5E46v5dSkWjn45d0YjCJQQjohGxZJqIP22PiUk8A1YQufQjaGEw/exec',

  // Respaldo local (se usa si SCRIPT_URL está vacío o falla).
  PROMOTIONS_PATH: 'data/promotions.json',
  AGENCIES_PATH: 'data/agencies.json',

  // Fase 0 (Supabase): usar SOLO la anon key pública. Nunca poner service_role en frontend.
  // Cuando estén configurados, el catálogo lee desde Supabase (RLS) y cae a Script/JSON si falla.
  SUPABASE_URL: 'https://xqhchvlrvytpitgeokeu.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhxaGNodmxydnl0cGl0Z2Vva2V1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MzQwNDUsImV4cCI6MjExMzIxMDA0NX0.YlBJRcg2VSWlhdi8_IzgX0FEYlscJRZpbf2MQ-4Ib6E'
};
