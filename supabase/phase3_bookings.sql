-- Fase 3: reservas, hold de cupo e idempotencia de webhooks
-- Ejecutar DESPUÉS de schema.sql, rls.sql, phase1_auth.sql y phase2_cupos.sql

-- 1) Bookings: dedupe + hold de cupo ----------------------------------------
alter table public.bookings
  add column if not exists request_key text unique,
  add column if not exists confirmed_at timestamptz,
  add column if not exists hold_expires_at timestamptz,
  add column if not exists cupo_hold_applied boolean not null default false,
  add column if not exists mp_payment_status text,
  add column if not exists checkout_url text,
  add column if not exists last_webhook_at timestamptz;

create index if not exists idx_bookings_request_key on public.bookings(request_key);
create index if not exists idx_bookings_hold_expires_at on public.bookings(hold_expires_at);
create index if not exists idx_bookings_mp_payment_id on public.bookings(mp_payment_id);

-- 2) Payment events: varios eventos por payment ------------------------------
-- Antes mp_payment_id era unique; eso impedía procesar pending -> approved.
alter table public.payment_events drop constraint if exists payment_events_mp_payment_id_key;
create index if not exists idx_payment_events_mp_payment_id on public.payment_events(mp_payment_id);
create index if not exists idx_payment_events_booking_id on public.payment_events(booking_id);

-- 3) RPCs atómicos de cupo (solo service_role) -------------------------------
create or replace function public.reservar_cupo(p_promotion_id text, p_qty int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ok boolean := false;
begin
  if p_qty is null or p_qty < 1 then
    raise exception 'Cantidad inválida';
  end if;

  update public.promotions
     set cupo_reservado = cupo_reservado + p_qty
   where id = p_promotion_id
     and status = 'active'
     and cupo_total is not null
     and (cupo_total - cupo_reservado - cupo_bloqueado) >= p_qty
  returning true into v_ok;

  return coalesce(v_ok, false);
end;
$$;

create or replace function public.liberar_cupo(p_promotion_id text, p_qty int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ok boolean := false;
begin
  if p_qty is null or p_qty < 1 then
    raise exception 'Cantidad inválida';
  end if;

  update public.promotions
     set cupo_reservado = greatest(cupo_reservado - p_qty, 0)
   where id = p_promotion_id
     and cupo_reservado >= p_qty
  returning true into v_ok;

  return coalesce(v_ok, false);
end;
$$;

revoke all on function public.reservar_cupo(text, integer) from anon, authenticated;
grant execute on function public.reservar_cupo(text, integer) to service_role;

revoke all on function public.liberar_cupo(text, integer) from anon, authenticated;
grant execute on function public.liberar_cupo(text, integer) to service_role;

-- Notas:
-- - Las Netlify Functions usan service_role (bypassea RLS) y son el único cliente
--   autorizado a llamar estas RPC y a escribir bookings/payment_events.
-- - El webhook vuelve a consultar Mercado Pago antes de confirmar (reconciliación).
-- - expira_holds libera cupos de reservas abandonadas después de CHECKOUT_HOLD_MINUTES.
