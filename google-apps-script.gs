/**
 * ============================================================
 *  DESTINOS Y VIAJES - Google Apps Script (Web App)
 * ============================================================
 *  Este script lee tu Google Sheet y devuelve los viajes en
 *  formato JSON para que tu página web los muestre.
 *
 *  INSTRUCCIONES DE INSTALACIÓN:
 *
 *  1. Crea una planilla en https://sheets.google.com
 *  2. En la fila 1 coloca EXACTAMENTE estos encabezados:
 *     nombre | precio | descripcion | imagen | url | badge | activo
 *
 *  3. Completa una fila por cada viaje. Ejemplo:
 *     nombre:      Bariloche
 *     precio:      1299            (número, o texto como "Consultar")
 *     descripcion: Paquete completo con alojamiento y traslados
 *     imagen:      https://...     (opcional, URL de la foto)
 *     url:         https://...     (opcional, link del paquete)
 *     badge:       Oferta          (opcional, etiqueta de la tarjeta)
 *     activo:      SI              (poné NO para ocultarlo sin borrarlo)
 *
 *  4. En la planilla: Extensiones > Apps Script
 *  5. Borra el contenido y pega TODO este código
 *  6. Si tu hoja NO se llama "Viajes", cambia el nombre abajo
 *     en NOMBRE_HOJA (o renombra la pestaña de tu hoja a "Viajes")
 *  7. Guarda (ícono de disquete)
 *  8. Click en "Implementar" > "Nueva implementación"
 *     - Tipo: "Aplicación web"
 *     - Ejecutar como: "Yo" (tu cuenta)
 *     - Quién tiene acceso: "Cualquier persona"   <-- IMPORTANTE
 *  9. Click en "Implementar", autoriza los permisos y COPIA la URL
 *     que te da (termina en /exec)
 * 10. Pega esa URL en tu archivo index.js, en la línea:
 *     SCRIPT_URL: 'PEGAR_TU_URL_AQUI'
 *
 *  ¡Listo! Cada vez que modifiques la planilla, la web se
 *  actualizará sola (según el intervalo configurado en index.js).
 * ============================================================
 */

const SPREADSHEET_ID = "14Y-H2oj-F45SvWMvUeNbgkGWoyBNKMVG-b55PVFYMgU"; // ID de la planilla donde se guardarán los datos
const NOMBRE_HOJA = "Viajes"; // <-- pestaña que contiene los destinos
const NOMBRE_HOJA_CONTACTO = "Consultas"; // <-- pestaña donde se guardarán las consultas del formulario

function doGet(e) {
  try {
    let libro;
    if (
      SPREADSHEET_ID &&
      SPREADSHEET_ID.indexOf(" ") === -1 &&
      SPREADSHEET_ID.length > 20
    ) {
      libro = SpreadsheetApp.openById(SPREADSHEET_ID);
    } else {
      libro = SpreadsheetApp.getActiveSpreadsheet();
    }

    if (!libro) {
      return respuestaJSON({
        status: "error",
        mensaje:
          "No se pudo abrir la planilla. Verificá SPREADSHEET_ID o que el script esté ligado a la hoja.",
      });
    }

    let hoja = libro.getSheetByName(NOMBRE_HOJA);
    let hojaUsada = NOMBRE_HOJA;

    if (!hoja) {
      const hojas = libro.getSheets();
      if (hojas.length === 0) {
        return respuestaJSON({
          status: "error",
          mensaje: "No se encontró ninguna hoja en el archivo.",
        });
      }
      hoja = hojas[0];
      hojaUsada = hoja.getName();
    }

    const valores = hoja.getDataRange().getValues();

    if (valores.length < 2) {
      return respuestaJSON({ status: "success", data: [] });
    }

    const encabezados = valores[0].map((h) =>
      String(h)
        .toLowerCase()
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
    );

    const viajes = [];

    for (let i = 1; i < valores.length; i++) {
      const fila = valores[i];
      const viaje = {};

      encabezados.forEach((encabezado, indice) => {
        if (encabezado) viaje[encabezado] = fila[indice];
      });

      if (!viaje.nombre || String(viaje.nombre).trim() === "") continue;
      if (String(viaje.activo).toUpperCase().trim() === "NO") continue;

      viajes.push({
        nombre: String(viaje.nombre || "").trim(),
        precio: viaje.precio !== undefined ? String(viaje.precio).trim() : "",
        descripcion: String(viaje.descripcion || "").trim(),
        imagen: String(viaje.imagen || "").trim(),
        url: String(viaje.url || "").trim(),
        badge: String(viaje.badge || "").trim() || "Paquetes",
      });
    }

    return respuestaJSON({ status: "success", data: viajes, hoja: hojaUsada });
  } catch (error) {
    return respuestaJSON({ status: "error", mensaje: error.toString() });
  }
}

function doPost(e) {
  try {
    const datos = e && e.parameter ? e.parameter : {};
    const cuerpo =
      e && e.postData && e.postData.contents
        ? JSON.parse(e.postData.contents)
        : {};

    const nombre = cuerpo.nombre || datos.nombre || "";
    const email = cuerpo.email || datos.email || "";
    const telefono = cuerpo.telefono || datos.telefono || "";
    const destino = cuerpo.destino || datos.destino || "";
    const mensaje = cuerpo.mensaje || datos.mensaje || "";
    const fecha =
      cuerpo.fecha || datos.fecha || new Date().toLocaleString("es-AR");

    const libro = SpreadsheetApp.openById(SPREADSHEET_ID);
    let hoja = libro.getSheetByName(NOMBRE_HOJA_CONTACTO);

    if (!hoja) {
      hoja = libro.insertSheet(NOMBRE_HOJA_CONTACTO);
      hoja.appendRow([
        "nombre completo",
        "email",
        "telefono",
        "destino de interes",
        "mensaje",
        "fecha",
      ]);
    }

    hoja.appendRow([nombre, email, telefono, destino, mensaje, fecha]);

    return respuestaJSON({
      success: true,
      mensaje: "Consulta guardada correctamente",
    });
  } catch (error) {
    return respuestaJSON({ success: false, mensaje: error.toString() });
  }
}

function respuestaJSON(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON
  );
}
