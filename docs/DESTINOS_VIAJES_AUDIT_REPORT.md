# Auditoría de Destinos y Viajes

**Fecha:** 2026-10-28  
**Repositorio auditado:** [BrunoGentile/Destinos_Viajes](https://github.com/BrunoGentile/Destinos_Viajes)  
**Sitio publicado:** [destinosyviajes.netlify.app](https://destinosyviajes.netlify.app/)  
**Rama inspeccionada:** `master`  
**Tipo de revisión:** inspección de código fuente y páginas públicas; no incluye acceso a cuentas de Google, al panel de Netlify, a credenciales de proveedores ni a cuentas de pago.

## 1. Resumen ejecutivo

La base actual es un **prototipo de catálogo/landing estático** con HTML, CSS, JavaScript y Google Apps Script/Sheets. No es todavía un marketplace multiproveedor transaccional. No se encontró backend de autenticación, API propia, base relacional, módulo de reserva, sistema de pagos, atribución de vendedores, comisiones, suscripciones, pruebas automatizadas ni configuración de despliegue versionada.

Se recomienda conservar la identidad visual, el contenido institucional útil y parte del CSS como referencia, pero **no extender el flujo de datos ni la autenticación actuales hacia operaciones financieras**. La evolución más segura es introducir una aplicación con frontend y backend definidos, base PostgreSQL, autenticación gestionada, políticas de acceso en servidor y un catálogo con trazabilidad de fuente/fecha/estado.

**Estado estimado:**

- Landing y formulario visual: presentes en código.
- Lectura de catálogo desde Google Sheets: implementada en código, operación real no verificada de extremo a extremo.
- Envío del formulario: intenta enviar por Apps Script, pero el frontend no puede confirmar el resultado por utilizar `mode: 'no-cors'`.
- Inicio de sesión: pantalla/prototipo presente; no hay backend de autenticación versionado y la URL apunta a localhost.
- Registro de usuarios: no se encontró `signup.html` ni una ruta/backend de registro.
- Marketplace, reservas, pagos, roles, vendedores, proveedores, comisiones y suscripciones: no implementados en los archivos inspeccionados.

## 2. Alcance y método

Se inspeccionaron la raíz del repositorio, `index.html`, `index.js`, `css/estilo.css`, `login.html`, `css/login.css`, `google-apps-script.gs` e `INSTRUCCIONES.md`; también se consultó la página pública. La raíz publicada por GitHub contiene `.vscode/`, `INSTRUCCIONES.md`, `css/`, `google-apps-script.gs`, `index.html`, `index.js` y `login.html`. Dentro de `css/` están `estilo.css` y `login.css`.

No aparecen en la raíz inspeccionada `package.json`, lockfile, `README.md`, `signup.html`, servidor/API, migraciones SQL, directorio de pruebas, workflow de CI ni archivo de configuración de Netlify. El último commit consultado fue `43cda28340e067dc189ae7cfb313d4a2a58e1d18` (“listo”, 2026-08-06 UTC); esto no prueba por sí solo qué versión está publicada actualmente. No se ejecutaron pruebas automatizadas: no se encontró suite/configuración de test, y la revisión disponible fue de código fuente y páginas públicas. No se revisaron configuraciones privadas ni posibles scripts ejecutados manualmente fuera del repositorio.

La página pública muestra la estructura institucional y el formulario. El extractor de páginas no ejecuta de forma equivalente a un navegador todos los scripts de cliente; por lo tanto, la presencia/ausencia visual de tarjetas en esa extracción **no demuestra por sí sola** si la carga funciona para un usuario real. La URL de Apps Script del catálogo no pudo validarse con la herramienta de navegación; se necesita una prueba manual de navegador y una comprobación de la implementación real de Google Apps Script.

## 3. Hallazgos técnicos

### 3.1 `index.html`

- Contiene navegación por anclas, hero, sección de destinos, propuesta de valor y formulario de contacto.
- No contiene buscador, filtros, selector de salida, comparador, carrito, checkout ni paneles por perfil.
- No enlaza al login.
- Publica afirmaciones como “Mejor Precio Garantizado”, asistencia/seguros 24/7 y “Más de 15 años” sin evidencia presente en el repositorio. Deben demostrarse documentalmente o quitarse/reformularse antes del lanzamiento comercial.
- El pie conserva copyright de 2024, aunque el repositorio tiene cambios de 2026; revisar vigencia.

### 3.2 `index.js`

- `CONFIG` contiene URLs de dos Web Apps de Google Apps Script y un número de WhatsApp en el código público. Las URLs no son contraseñas, pero un endpoint público no debe tratarse como secreto ni como control de autorización.
- Intenta obtener el catálogo mediante `fetch()` y lo vuelve a consultar cada 60 segundos.
- Si falla la configuración o la primera carga, utiliza `DESTINOS_RESPALDO` con nombres y precios de ejemplo (Bariloche, Cataratas, Ushuaia y Florianópolis). Esto puede presentar valores no verificados como ofertas reales. **Bloqueo P0:** reemplazar el fallback comercial por un estado vacío/error que no publique precios ficticios.
- Si una oferta no tiene imagen, usa `picsum.photos`, por lo que podría mostrar una imagen genérica que no representa el destino. No usar imágenes ilustrativas como si fueran fotos del paquete.
- `obtenerLink(viaje)` devuelve siempre un enlace de WhatsApp y no utiliza el `viaje.url` del catálogo; no existe detalle del producto ni reserva online.
- El renderizado crea HTML con datos procedentes del Sheet. La función de escape basada en `textContent`/`innerHTML` sirve para texto, pero no constituye una codificación contextual robusta para atributos HTML, URLs y manejadores inline. Usar DOM APIs o escape específico por contexto; validar URLs permitidas (`https:`) en servidor.
- La carga y el formulario escriben datos en consola; el formulario registra allí datos personales enviados por el usuario. Eliminar ese logging en producción.
- El formulario usa `mode: 'no-cors'` y después muestra éxito aunque el navegador no pueda leer ni validar la respuesta del servidor. Debe utilizarse un backend con respuesta legible, validación y estados de éxito/error verdaderos.

### 3.3 `google-apps-script.gs`

- `doGet()` lee datos de una hoja de Google Sheets, construye tarjetas básicas y omite filas cuyo campo `activo` sea exactamente `NO`.
- Si no encuentra la pestaña `Viajes`, intenta utilizar la primera hoja disponible. Ese fallback es innecesario y aumenta el riesgo de leer una hoja incorrecta si cambia la estructura. Debe fallar de forma cerrada y no leer otra hoja automáticamente.
- `doPost()` acepta campos de formulario y agrega filas en `Consultas`, creando la pestaña si falta.
- No se observan límites de tamaño, validación de esquema, normalización, CAPTCHA, throttling/rate limit, protección antispam, políticas de retención o una respuesta de éxito verificable desde el cliente. Al ser una Web App pública en la configuración documentada, el endpoint de escritura puede ser abusado para generar spam/costos/ruido.
- Una entrada que comience con `=` puede ser interpretada como fórmula en una hoja de cálculo. Neutralizar valores que se escriben como texto y validar longitudes y tipos.
- El código devuelve el error interno con `error.toString()`; evitar exponer detalles internos al cliente.
- El ID de Spreadsheet y los endpoints quedan visibles en el repositorio. El ID no equivale necesariamente a una credencial, pero las hojas deben tener permisos mínimos y no contener secretos ni datos sensibles innecesarios.

### 3.4 `login.html`

- La URL de API es `http://localhost:8090/api/auth`; solo funcionaría en un entorno local específico y no constituye una integración de producción.
- Envía el campo `contrasena`, que debe coincidir exactamente con el contrato de la API —la cual no está en el repositorio—.
- Guarda el token y los datos de usuario en `localStorage`. Un XSS en el mismo origen podría leer el token; para una aplicación transaccional, preferir sesión gestionada con cookies `HttpOnly`, `Secure` y `SameSite` mediante backend/BFF, o justificar y mitigar explícitamente otra estrategia.
- No hay guardas de rutas ni verificación de roles en servidor porque no se encontró la API. Guardar `usuario` en el navegador no constituye autorización.
- El enlace “Regístrate aquí” apunta a `signup.html`, que no aparece versionado. El enlace “¿Olvidaste tu contraseña?” apunta a un ancla sin flujo visible.
- La pantalla no está enlazada desde la home.

### 3.5 CSS e instrucciones

- `css/estilo.css` y `css/login.css` son reutilizables como referencia visual, previa revisión de accesibilidad, contraste, diseño móvil y deuda de estilos.
- `INSTRUCCIONES.md` explica desplegar Apps Script con acceso “Cualquier persona” y confiar la lectura a un endpoint público. Esta configuración es útil para un catálogo público muy simple, pero no sirve para datos privados, escritura confiable ni operaciones de un marketplace.
- No se encontró una suite de pruebas o un pipeline de validación versionado.

## 4. Riesgos priorizados

| Prioridad | Riesgo | Acción requerida |
|---|---|---|
| P0 | Precios/ofertas ficticias aparecen si falla la carga | Quitar los datos de respaldo comerciales; usar estado de error sin precio ni CTA de compra |
| P0 | No hay backend de auth y la URL de login es localhost | No presentar el login actual como funcional; implementar identidad y autorización de servidor |
| P0 | Formulario público sin controles antispam/validación y éxito simulado | Sustituir por endpoint validado con límites, logs seguros y respuesta verificable |
| P0 | No hay verificación de disponibilidad/tarifa antes de vender | Introducir estados `pendiente_de_confirmacion` y bloqueo de checkout hasta confirmación registrada |
| P0 | Roles/aislamiento de proveedor inexistentes | Implementar autorización server-side y políticas RLS; probar acceso cruzado |
| P1 | Posible XSS/URL injection por interpolar campos del Sheet en HTML | DOM APIs, validación de URLs y tests con payloads maliciosos |
| P1 | PII en consola y falta de política de privacidad visible | Eliminar logs sensibles, informar finalidad/responsable/derechos y definir retención |
| P1 | Catálogo no guarda fuente, fecha, estado ni versiones de precio | Añadir historial de importaciones y snapshots de tarifas/disponibilidad |
| P1 | Atribución y comisiones sin modelo de auditoría | Registrar eventos, reglas versionadas y libro de movimientos inmutable |
| P2 | Sin tests, CI, monitorización ni backup documentado | Agregar pruebas automáticas, alertas y restore drill antes del lanzamiento |

## 5. Qué conservar y qué reemplazar

**Conservar como referencia:** marca, textos que sean verdaderos, contacto público tras confirmar que sigue vigente, estructura de landing, partes de los estilos, campos actuales del formulario como borrador de requisitos, Google Sheet como fuente de migración temporal y el historial del repositorio.

**Reemplazar progresivamente:** Apps Script como base operativa, los datos hardcodeados de respaldo, renderizado de oferta sin validaciones, login local, persistencia del token en `localStorage`, y cualquier proceso que asuma una disponibilidad o precio vigente sin evidencia.

**No hacer:** conectar el checkout a los datos actuales sin normalizar y validar; copiar contraseñas/keys a frontend; convertir el Sheet público en una base de datos transaccional; tratar la autorización para publicar flyers como autorización para cobrar, emitir reservas o reutilizar todas las fotos.

## 6. Camino de migración

1. Crear una rama de trabajo y respaldar el estado actual sin modificar `master`.
2. Exportar la planilla a CSV bajo acceso privado y revisar que solo contenga datos de catálogo que puedan publicarse.
3. Mapear los campos actuales (`nombre`, `precio`, `descripcion`, `imagen`, `url`, `badge`, `activo`) a un formato de staging; datos incompletos quedan como `null`, no se completan por inferencia.
4. Crear la nueva base relacional y un proceso de importación idempotente con reporte de filas rechazadas/duplicadas.
5. Mantener el catálogo antiguo en modo lectura como referencia hasta que el nuevo catálogo haya pasado pruebas de aceptación.
6. Cambiar DNS/despliegue cuando la nueva aplicación supere seguridad, QA y pruebas de pago sandbox.
7. Revocar o limitar las Web Apps antiguas y revisar permisos de Sheet cuando ya no sean necesarias.

## 7. Validaciones pendientes para cerrar la auditoría operativa

- Ver en DevTools del navegador real si el endpoint del catálogo responde, qué formato entrega, cuántas filas incluye y qué permisos exige.
- Verificar los permisos reales del Sheet y de ambas Web Apps; no inferirlos desde el código.
- Comprobar si el formulario inserta una fila y si el usuario recibe un resultado correcto.
- Confirmar si hay despliegues/configuración fuera de GitHub.
- Confirmar alcance contractual de los cuatro proveedores para catálogo, imágenes, tarifas, reservas, confirmaciones, cobro y tratamiento/transferencia de datos personales.
- Confirmar con contador/abogado el sujeto que vende, factura, recibe el pago, procesa la devolución y liquida comisiones.

## 8. Referencias precisas al código revisado

- [`index.html` — propuesta de valor y formulario](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/index.html#L24-L90).
- [`index.js` — endpoints públicos, precios de respaldo y carga de catálogo](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/index.js#L13-L42) y [link de tarjeta que siempre abre WhatsApp](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/index.js#L217-L225).
- [`index.js` — carga y fallback del catálogo](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/index.js#L255-L300) y [formulario `no-cors`/logs](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/index.js#L323-L379).
- [`google-apps-script.gs` — lectura del catálogo y fallback a la primera pestaña](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/google-apps-script.gs#L46-L123) y [endpoint de escritura del formulario](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/google-apps-script.gs#L125-L170).
- [`login.html` — API local, token en `localStorage` y redirección](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/login.html#L55-L116).
- [`INSTRUCCIONES.md` — configuración de Apps Script con acceso público](https://github.com/BrunoGentile/Destinos_Viajes/blob/master/INSTRUCCIONES.md#L30-L88).

## 9. Fuentes técnicas y normativas revisadas

- Repositorio: https://github.com/BrunoGentile/Destinos_Viajes
- Home publicada: https://destinosyviajes.netlify.app/
- Noche y Día: https://nocheydiaturismo.com/
- Pedraza: https://pedraza.com.ar/
- Meridiano: https://www.meridianoturismo.com.ar/
- Oeste Viajes: https://www.oesteviajes.com/
- Ley 18.829 (abrogación indicada en la ficha oficial por art. 349 del DNU 70/2023): https://www.argentina.gob.ar/normativa/nacional/ley-18829-27128
- Ley 24.240, texto actualizado: https://www.argentina.gob.ar/normativa/nacional/638/actualizacion
- Disposición 954/2025, derecho de arrepentimiento: https://www.argentina.gob.ar/normativa/nacional/disposici%C3%B3n-954-2025-417152/texto
- Ley 25.326, texto actualizado: https://www.argentina.gob.ar/normativa/nacional/64790/actualizacion
- AAIP, datos personales y registro de bases: https://www.argentina.gob.ar/aaip/datospersonales
- ARCA, facturación de monotributistas: https://www.arca.gob.ar/monotributo/ayuda/facturacion.asp
- Mercado Pago, Split de Pagos marketplace 1:1: https://www.mercadopago.com.ar/developers/es/docs/split-payments/split-1-1/integration-configuration/integrate-marketplace
- Mercado Pago, requisitos Split: https://www.mercadopago.com.ar/developers/es/docs/split-payments/split-1-1/prerequisites
- Mercado Pago, Split 1:N: https://www.mercadopago.com.ar/developers/es/docs/checkout-api-orders/resources/split-payments-1-n

> Esta auditoría es técnica y de producto, no un dictamen legal ni una prueba de funcionamiento de servicios privados.
