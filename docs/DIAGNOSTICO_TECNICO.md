# DIAGNOSTICO_TECNICO.md

## Auditoría rápida
Archivos: index.html/js, css, login.html, google-apps-script.gs, INSTRUCCIONES.md. Nuevas páginas: catalogo.html, detalle.html, comparador.html, admin.html + js/css + data + scripts.

## Funciona
- Landing básico
- Catálogo con filtros/orden
- Detalle/comparador
- WhatsApp
- Admin local
- Carga desde Sheets (Apps Script)

## Limitaciones
- Sin auth real/roles
- Sin BD relacional
- Sin reservas/pagos
- Sin comisiones/suscripciones
- Persistencia compartida limitada (JSON/local)
- Sin RLS
- Sin auditoría
- Integración proveedores manual/parcial

## Recomendado conservar
- Estructura HTML/CSS base
- Lógica WhatsApp/filtros
- Esquema data unificado

## Reemplazar/migrar
- Auth
- Persistencia
- Lógica reservas/pagos
- Paneles por rol
- Backend API
