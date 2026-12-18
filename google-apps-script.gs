/**
 * ============================================================
 *  DESTINOS Y VIAJES - Google Apps Script (Web App)
 * ============================================================
 *  Este script lee tu Google Sheet y devuelve los viajes en
 *  formato JSON para que tu página web los muestre.
 *
 *  INSTALACIÓN RÁPIDA:
 *  1. Abrí tu planilla de Google Sheets (la que tiene los destinos).
 *  2. Extensiones > Apps Script.
 *  3. Pegá TODO este código y guardá.
 *  4. Implementar > Nueva implementación > Aplicación web:
 *       - Ejecutar como: Yo
 *       - Quién tiene acceso: Cualquier persona
 *  5. Copiá la URL /exec y pegala en index.js (SCRIPT_URL).
 *
 *  ESTRUCTURA DE LA HOJA "Viajes" (fila 1 = encabezados):
 *  nombre | precio | descripcion | imagen | url | badge | activo
 * ============================================================
 */

// OPCIONAL: pegá aquí el ID de tu planilla (lo que va entre /d/ y /edit en la URL).
// Si lo dejás vacío, el script usa la planilla donde está instalado (recomendado).
const SPREADSHEET_ID = "https://docs.google.com/spreadsheets/d/e/2PACX-1vR_aDGTiHAUSmAMRPa_nyEXIHi7q3WV-CgRP1HWu901fybKiPFLMSOesDaBvHTd6F4fk7T8iG32zNfZ/pubhtml?gid=0&amp;single=true&amp;widget=true&amp;headers=false";

const NOMBRE_HOJA = "Viajes"; // pestaña con destinos
const NOMBRE_HOJA_CONTACTO = "Consultas"; // pestaña para consultas del formulario

function obtenerLibro() {
  const id = String(SPREADSHEET_ID || "").trim();
  if (id && !id.includes("PEGAR") && id.length > 10) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (e) {
      // si falla, intentar con la planilla activa
    }
  }
  const activo = SpreadsheetApp.getActiveSpreadsheet();
  if (activo) return activo;
  throw new Error(
    "No se pudo abrir la planilla. Vinculá el script desde Extensiones > Apps Script dentro de tu Google Sheet, o configurá SPREADSHEET_ID."
  );
}

function doGet(e) {
  try {
    const libro = obtenerLibro();

    let hoja = libro.getSheetByName(NOMBRE_HOJA);
    let hojaUsada = NOMBRE_HOJA;

    if (!hoja) {
      const hojas = libro.getSheets();
      if (!hojas || hojas.length === 0) {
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
      return respuestaJSON({ status: "success", data: [], hoja: hojaUsada });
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
    return respuestaJSON({ status: "error", mensaje: String(error) });
  }
}

function doPost(e) {
  try {
    const datos = e && e.parameter ? e.parameter : {};
    let cuerpo = {};
    try {
      cuerpo =
        e && e.postData && e.postData.contents
          ? JSON.parse(e.postData.contents)
          : {};
    } catch (err) {
      cuerpo = {};
    }

    const nombre = cuerpo.nombre || datos.nombre || "";
    const email = cuerpo.email || datos.email || "";
    const telefono = cuerpo.telefono || datos.telefono || "";
    const destino = cuerpo.destino || datos.destino || "";
    const mensaje = cuerpo.mensaje || datos.mensaje || "";
    const fecha =
      cuerpo.fecha || datos.fecha || new Date().toLocaleString("es-AR");

    const libro = obtenerLibro();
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
    return respuestaJSON({ success: false, mensaje: String(error) });
  }
}

function respuestaJSON(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON
  );
}
