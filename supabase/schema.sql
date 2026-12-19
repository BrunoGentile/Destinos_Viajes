-- Fase 0: esquema base (Supabase/Postgres)
-- Compatible con data/agencies.csv y data/promotions.csv

create extension if not exists pgcrypto;

-- Agencias
create table if not exists public.agencies (
  id text primary key,
  name text not null,
  website text,
  logo text,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Promociones / paquetes
create table if not exists public.promotions (
  id text primary key,
  agency_id text not null references public.agencies(id) on delete restrict,
  name text,
  destination text,
  region text,
  country text,
  departure_month int,
  departure_year int,
  departure_date date,
  duration_days int,
  duration_nights int,
  transport text,
  price numeric(12,2),
  currency text,
  price_basis text,
  taxes_fees_note text,
  hotel text,
  meals text,
  accommodation_type text,
  departure_place text,
  financing text,
  availability text,
  description text,
  services_included text,
  services_not_included text,
  cancellation_conditions text,
  image text,
  source_url text,
  status text not null default 'active' check (status in ('active','paused','expired','archived')),
  featured boolean not null default false,
  discount_verified boolean not null default false,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  verified boolean not null default true
);

create index if not exists idx_promotions_agency_id on public.promotions(agency_id);
create index if not exists idx_promotions_status on public.promotions(status);
create index if not exists idx_promotions_departure on public.promotions(departure_year, departure_month, departure_date);
create index if not exists idx_promotions_destination on public.promotions(destination);

-- Perfiles (1:1 con auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null check (role in ('admin','agency','seller')),
  agency_id text references public.agencies(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_agency_id on public.profiles(agency_id);

-- Reservas (cliente final sin login)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  promotion_id text not null references public.promotions(id) on delete restrict,
  agency_id text not null references public.agencies(id) on delete restrict,
  seller_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  qty int not null default 1 check (qty > 0),
  unit_price numeric(12,2) not null,
  currency text not null,
  total_amount numeric(12,2) not null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','paid','cancelled','expired','manual_review')),
  mp_preference_id text,
  mp_payment_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_promotion_id on public.bookings(promotion_id);
create index if not exists idx_bookings_agency_id on public.bookings(agency_id);
create index if not exists idx_bookings_status on public.bookings(status);

-- Eventos de pago (idempotencia webhook)
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'mercadopago',
  event_key text unique,
  mp_payment_id text unique,
  booking_id uuid references public.bookings(id) on delete set null,
  payload jsonb,
  processed_ok boolean not null default false,
  error text,
  processed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_agencies_updated_at on public.agencies;
create trigger set_agencies_updated_at before update on public.agencies
for each row execute function public.set_updated_at();

drop trigger if exists set_promotions_updated_at on public.promotions;
create trigger set_promotions_updated_at before update on public.promotions
for each row execute function public.set_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_bookings_updated_at on public.bookings;
create trigger set_bookings_updated_at before update on public.bookings
for each row execute function public.set_updated_at();
