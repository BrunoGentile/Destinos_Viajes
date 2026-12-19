-- Fase 0: RLS base
-- Principio: deny por defecto. Abrir solo lo necesario.

alter table public.agencies enable row level security;
alter table public.promotions enable row level security;
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.payment_events enable row level security;

-- Helpers
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.active = true
  );
$$;

create or replace function public.current_agency_id()
returns text language sql stable security definer set search_path = public as $$
  select p.agency_id from public.profiles p where p.id = auth.uid() and p.active = true limit 1;
$$;

-- AGENCIES: lectura pública solo activas; escritura admin
 drop policy if exists "agencies_public_read_active" on public.agencies;
create policy "agencies_public_read_active" on public.agencies
for select using (active = true);

 drop policy if exists "agencies_admin_all" on public.agencies;
create policy "agencies_admin_all" on public.agencies
for all using (public.is_admin()) with check (public.is_admin());

-- PROMOTIONS: lectura pública solo activas; admin total; agency solo las suyas
 drop policy if exists "promotions_public_read_active" on public.promotions;
create policy "promotions_public_read_active" on public.promotions
for select using (status = 'active');

 drop policy if exists "promotions_admin_all" on public.promotions;
create policy "promotions_admin_all" on public.promotions
for all using (public.is_admin()) with check (public.is_admin());

 drop policy if exists "promotions_agency_select_own" on public.promotions;
create policy "promotions_agency_select_own" on public.promotions
for select using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'agency' and p.active = true and p.agency_id = promotions.agency_id
  )
);

 drop policy if exists "promotions_agency_insert_own" on public.promotions;
create policy "promotions_agency_insert_own" on public.promotions
for insert with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'agency' and p.active = true and p.agency_id = promotions.agency_id
  )
);

 drop policy if exists "promotions_agency_update_own" on public.promotions;
create policy "promotions_agency_update_own" on public.promotions
for update using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'agency' and p.active = true and p.agency_id = promotions.agency_id
  )
) with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'agency' and p.active = true and p.agency_id = promotions.agency_id
  )
);

-- PROFILES: cada usuario ve su perfil; admin ve/gestiona todos
 drop policy if exists "profiles_select_self" on public.profiles;
create policy "profiles_select_self" on public.profiles
for select using (id = auth.uid() or public.is_admin());

 drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
for all using (public.is_admin()) with check (public.is_admin());

-- BOOKINGS: no acceso público directo por anon (se crean/confirmar por Netlify Function con service_role).
-- Admin ve todo; agency ve reservas de su agencia; seller ve las suyas.
 drop policy if exists "bookings_admin_all" on public.bookings;
create policy "bookings_admin_all" on public.bookings
for all using (public.is_admin()) with check (public.is_admin());

 drop policy if exists "bookings_agency_select_own" on public.bookings;
create policy "bookings_agency_select_own" on public.bookings
for select using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'agency' and p.active = true and p.agency_id = bookings.agency_id
  )
);

 drop policy if exists "bookings_seller_select_own" on public.bookings;
create policy "bookings_seller_select_own" on public.bookings
for select using (seller_id = auth.uid());

-- PAYMENT_EVENTS: solo admin lectura (las escribe service_role, que bypassea RLS)
 drop policy if exists "payment_events_admin_select" on public.payment_events;
create policy "payment_events_admin_select" on public.payment_events
for select using (public.is_admin());
