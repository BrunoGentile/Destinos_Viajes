# Cómo conectar tu web con Google Sheets

Esta guía te muestra cómo cargar los viajes desde una planilla de Google Sheets para que la página se actualice automáticamente cada vez que la modifiques.

---

## Paso 1: Crear la planilla de Google

1. Entrá a [https://sheets.google.com](https://sheets.google.com) y creá una planilla nueva.
2. Renombrá la pestaña de abajo (la hoja) como **`Viajes`** (doble click sobre "Hoja 1").
3. En la **fila 1** escribí estos encabezados, uno por columna (en minúsculas):

| nombre | precio | descripcion | imagen | url | badge | activo |
|--------|--------|-------------|--------|-----|-------|--------|

4. Completá una fila por cada viaje. Ejemplo:

| nombre | precio | descripcion | imagen | url | badge | activo |
|--------|--------|-------------|--------|-----|-------|--------|
| Bariloche | 150000 | 7 noches con aéreos, alojamiento y traslados | https://ejemplo.com/foto.jpg | | Oferta | SI |
| Cataratas del Iguazú | 98500 | 4 noches con excursiones incluidas | | | Paquetes | SI |
| Ushuaia | Consultar | Fin del mundo, 5 noches todo incluido | | https://nocheydiaturismo.com/paquetes?destino=Ushuaia | Nuevo | NO |

**Notas sobre las columnas:**
- **precio**: si es un número se muestra como `Desde $150.000`. Si escribís texto (ej: `Consultar`), se muestra tal cual.
- **imagen**: *(opcional)* URL de la foto. Si la dejás vacía se usa una imagen genérica.
- **url**: *(opcional)* link al paquete. Si la dejás vacía, la tarjeta abre WhatsApp con una consulta por ese destino.
- **badge**: *(opcional)* etiqueta de la tarjeta (`Oferta`, `Nuevo`, `Paquetes`...). Si está vacía usa "Paquetes".
- **activo**: poné `NO` para ocultar el viaje de la web sin borrarlo. Cualquier otro valor (o vacío) lo muestra.

---

## Paso 2: Instalar el script

1. En la planilla, andá a **Extensiones → Apps Script**.
2. Borrá el código que aparece y **pegá todo el contenido del archivo `google-apps-script.gs`** de este proyecto.
3. Guardá con el ícono del disquete 💾.

---

## Paso 3: Publicar como Aplicación Web

1. Click en **Implementar → Nueva implementación**.
2. En "Selecciona el tipo" elegí **Aplicación web**.
3. Configurá así:
   - **Descripción**: `API de viajes` (o lo que quieras)
   - **Ejecutar como**: `Yo (tu correo)`
   - **Quién tiene acceso**: **`Cualquier persona`** ← ⚠️ muy importante, si no la web no podrá leer los datos.
4. Click en **Implementar** y autorizá los permisos con tu cuenta de Google.
5. **Copiá la URL** que te da (termina en `/exec`).

---

## Paso 4: Conectar la página

1. Abrí el archivo **`index.js`**.
2. Buscá esta línea al principio:

```js
SCRIPT_URL: 'PEGAR_AQUI_LA_URL_DE_TU_WEB_APP',
```

3. Reemplazá el texto por la URL que copiaste:

```js
SCRIPT_URL: 'https://script.google.com/macros/s/AKfycb.../exec',
```

4. ¡Listo! Abrí `index.html` y vas a ver los viajes cargados desde tu planilla.

---

## Actualizaciones automáticas

- La página **recarga los datos automáticamente cada 60 segundos** (configurable en `index.js`, opción `INTERVALO_ACTUALIZACION`, en milisegundos).
- Cada visitante que tenga la página abierta verá los cambios sin recargar.
- Si cambiás el código del Apps Script en el futuro, recordá: **Implementar → Administrar implementaciones → editar → Nueva versión**, o los cambios no se aplicarán.

---

## Solución de problemas

| Problema | Solución |
|----------|----------|
| La web muestra "No se pudieron cargar los destinos" | Verificá que la URL en `index.js` sea la correcta (termina en `/exec`) y que el acceso sea "Cualquier persona". |
| Salen viajes de ejemplo (Bariloche, etc.) | Es el modo de respaldo: significa que no se pudo conectar al Sheet. Revisá la consola del navegador (F12). |
| Cambié la planilla y no se ve | Esperá hasta 60 segundos (el intervalo de actualización) o recargá la página con Ctrl+F5. |
| Error "No se encontró la hoja" | La pestaña de tu planilla debe llamarse `Viajes`, o cambiá `NOMBRE_HOJA` en el script. |
