export const DATA_CONFIG = {
  // Pegá aquí la URL /exec de tu Google Apps Script para cargar promociones y agencias en forma dinámica.
  // Ejemplo: 'https://script.google.com/macros/s/TU_DEPLOY_ID/exec'
  // Si queda vacío, el sitio usa los archivos locales data/promotions.json y data/agencies.json.
  SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwbu8UFtI2Zok1be2h5E46v5dSkWjn45d0YjCJQQjohGxZJqIP22PiUk8A1YQufQjaGEw/exec',

  // Respaldo local (se usa si SCRIPT_URL está vacío o falla).
  PROMOTIONS_PATH: 'data/promotions.json',
  AGENCIES_PATH: 'data/agencies.json'
};
