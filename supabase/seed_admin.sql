-- Ejecutar DESPUÉS de que el usuario admin se loguee por primera vez con Google.
-- Reemplazar el email por el del administrador real.

-- Ejemplo:
-- insert into public.profiles (id, email, role, active)
-- select id, email, 'admin', true
-- from auth.users
-- where email = 'tu-admin@correo.com'
-- on conflict (id) do update set role = 'admin', active = true;

where email = 'destinosyviajes01@gmail.com'

-- insert into public.profiles (id, email, role, active)
-- select id, email, 'admin', true
-- from auth.users
-- where email = 'tu-admin@correo.com'
-- on conflict (id) do update set role = 'admin', active = true;