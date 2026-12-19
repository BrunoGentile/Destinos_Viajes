# Cómo cargar promociones dinámicamente (Google Sheets)

La web puede leer promociones desde tu propia Google Sheet. Así podés cargar **muchas promociones de varias agencias** sin tocar código ni hacer deploy.

## 1) Crear la planilla

Creá una planilla con estas pestañas (nombres recomendados):

### Pestaña `Agencies`
Encabezados:
`id | name | website | active`

Ejemplo:
`noche-y-dia | Noche y Día Turismo | https://nocheydiaturismo.com/ | SI`

### Pestaña `Promotions`
Encabezados (podés usar solo los que necesites):
`id | agency_id | name | destination | departure_month | departure_year | departure_date | duration_days | duration_nights | transport | price | currency | price_basis | hotel | availability | source_url | status | last_verified_at | image | description`

Notas:
- `agency_id` debe coincidir con el `id` de la agencia.
- `price` vacío = “Consultar”.
- `status`: `active`, `paused`, `expired` o `archived` (solo `active` se muestra).
- `departure_month` acepta número (1-12) o nombre (`Enero`).
- Podés pegar filas masivas desde Excel/CSV.

## 2) Instalar el script

1. En la planilla: **Extensiones → Apps Script**.
2. Pegá todo el contenido de `google-apps-script.gs`.
3. Guardá.

> Si el script está instalado dentro de la misma planilla, dejá `SPREADSHEET_ID = ''` (recomendado).  
> No uses una URL `pubhtml` como ID.

## 3) Publicar como Web App

1. **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web**.
3. Configuración:
   - **Ejecutar como:** Yo
   - **Quién tiene acceso:** Cualquier persona
4. Autorizá permisos y copiá la URL que termina en `/exec`.

Cada vez que cambies el código del script: **Implementar → Administrar implementaciones → Editar → Nueva versión**.

## 4) Conectar la web

Abrí `js/config.js` y pegá la URL:

```js
export const DATA_CONFIG = {
  SCRIPT_URL: 'https://script.google.com/macros/s/TU_DEPLOY_ID/exec',
  PROMOTIONS_PATH: 'data/promotions.json',
  AGENCIES_PATH: 'data/agencies.json'
};
```

Listo: home, catálogo, detalle y comparador leerán la Sheet. Si la URL falla o queda vacía, usan el respaldo local `data/promotions.json`.

## 5) Probar

Abrí la URL `/exec` en el navegador. Deberías ver JSON con `"status":"success"` y los arrays `promotions` y `agencies`.

Si ves un error, revisá:
- que desplegaste una **nueva versión**,
- que “Quién tiene acceso” sea **Cualquier persona**,
- que los encabezados existan en la fila 1,
- que la pestaña se llame `Promotions` (o `Viajes`).
