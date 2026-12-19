# Supabase (Fase 0)

## 1) Crear proyecto
- Crear proyecto en Supabase.
- Copiar `Project URL` y `anon public key`.
- La `service_role key` se usa SOLO en Netlify Functions (nunca en frontend).

## 2) Crear tablas y RLS
En SQL Editor, ejecutar en este orden:
1. `schema.sql`
2. `rls.sql`

## 3) Importar datos actuales (sin perderlos)
Usar los CSV ya generados:
- `data/agencies.csv` -> tabla `agencies`
- `data/promotions.csv` -> tabla `promotions`

En Table Editor > Import CSV. Revisar tipos (price numérico, fechas, booleans).

## 4) Conectar frontend
En `js/config.js` completar:
```js
SUPABASE_URL: 'https://TU-PROYECTO.supabase.co',
SUPABASE_ANON_KEY: 'TU_ANON_KEY'
```

El frontend intentará Supabase primero; si falla, cae a Google Apps Script / JSON local.

## 5) Admin inicial
Cuando el admin inicie sesión con Google (fase 1), correr `seed_admin.sql` con su email.

## Notas de seguridad
- RLS habilitado en todas las tablas.
- Catálogo público: solo lectura de promociones `active` y agencias `active`.
- Reservas/pagos: no se insertan desde frontend público; se harán con Netlify Functions + service_role.
- Nunca exponer `service_role` ni tokens de Mercado Pago.
