-- Fase 1: bootstrap de perfiles al iniciar sesión con Google
-- Ejecutar en SQL Editor después de schema.sql y rls.sql

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, active)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    'seller',
    false -- admin debe activar/asignar rol
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Opcional: permitir que el usuario vea su propio perfil (ya existe policy)
-- Opcional: permitir que el usuario actualice su nombre (no rol/activo/agencia)
drop policy if exists "profiles_update_self_basic" on public.profiles;
create policy "profiles_update_self_basic" on public.profiles
for update
using (id = auth.uid())
with check (
  id = auth.uid()
  and role = (select p.role from public.profiles p where p.id = auth.uid())
  and active = (select p.active from public.profiles p where p.id = auth.uid())
  and agency_id is not distinct from (select p.agency_id from public.profiles p where p.id = auth.uid())
);
