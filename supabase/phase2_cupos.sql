-- Fase 2: gestión segura de promociones y cupos
-- Ejecutar DESPUÉS de schema.sql, rls.sql y phase1_auth.sql

-- 1) Columnas de cupo -------------------------------------------------------
alter table public.promotions
  add column if not exists cupo_total int,
  add column if not exists cupo_reservado int not null default 0,
  add column if not exists cupo_bloqueado int not null default 0;

-- Disponible calculado: NULL = no se informa cupo ("Consultar")
alter table public.promotions
  add column if not exists cupo_disponible int
  generated always as (
    case
      when cupo_total is null then null
      else greatest(cupo_total - cupo_reservado - cupo_bloqueado, 0)
    end
  ) stored;

alter table public.promotions drop constraint if exists promotions_cupo_total_check;
alter table public.promotions add constraint promotions_cupo_total_check
  check (cupo_total is null or cupo_total >= 0);

alter table public.promotions drop constraint if exists promotions_cupo_reservado_check;
alter table public.promotions add constraint promotions_cupo_reservado_check
  check (cupo_reservado >= 0);

alter table public.promotions drop constraint if exists promotions_cupo_bloqueado_check;
alter table public.promotions add constraint promotions_cupo_bloqueado_check
  check (cupo_bloqueado >= 0);

-- 2) Validación de cupos ----------------------------------------------------
create or replace function public.validar_cupos_promocion()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.cupo_total is not null and (new.cupo_reservado + new.cupo_bloqueado) > new.cupo_total then
    raise exception 'Reservados + bloqueados no pueden superar el cupo total';
  end if;
  return new;
end;
$$;

drop trigger if exists validar_cupos_promocion on public.promotions;
create trigger validar_cupos_promocion
  before insert or update of cupo_total, cupo_reservado, cupo_bloqueado on public.promotions
  for each row execute function public.validar_cupos_promocion();

-- 3) Dueño y campos protegidos ---------------------------------------------
-- Al crear desde una cuenta de agencia, el agency_id se toma del perfil.
-- Admin/service_role pueden enviar agency_id explicitamente.
create or replace function public.set_promotion_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub text := current_setting('request.jwt.claim.sub', true);
  v_role text;
  v_agency text;
begin
  if v_sub is not null and v_sub <> '' then
    select p.role, p.agency_id into v_role, v_agency
    from public.profiles p
    where p.id = v_sub::uuid and p.active = true;

    if coalesce(v_role, '') = 'agency' then
      new.agency_id := v_agency;
    end if;
  end if;

  if new.last_verified_at is null then
    new.last_verified_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists set_promotion_owner on public.promotions;
create trigger set_promotion_owner
  before insert on public.promotions
  for each row execute function public.set_promotion_owner();

-- Una agencia no puede auto-destacar ni auto-verificar una promoción.
create or replace function public.protect_promotion_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub text := current_setting('request.jwt.claim.sub', true);
  v_role text;
begin
  if v_sub is not null and v_sub <> '' then
    select p.role into v_role
    from public.profiles p
    where p.id = v_sub::uuid and p.active = true;

    if coalesce(v_role, '') = 'agency' then
      new.featured := old.featured;
      new.discount_verified := old.discount_verified;
      new.verified := old.verified;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_promotion_admin_fields on public.promotions;
create trigger protect_promotion_admin_fields
  before update on public.promotions
  for each row execute function public.protect_promotion_admin_fields();

-- 4) Auditoría ligera -------------------------------------------------------
create table if not exists public.promotion_audit (
  id bigint generated always as identity primary key,
  promotion_id text not null,
  actor uuid references auth.users(id) on delete set null,
  action text not null check (action in ('INSERT','UPDATE','DELETE')),
  payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_promotion_audit_promotion_id on public.promotion_audit(promotion_id);
create index if not exists idx_promotion_audit_created_at on public.promotion_audit(created_at desc);

alter table public.promotion_audit enable row level security;

drop policy if exists "promotion_audit_admin_select" on public.promotion_audit;
create policy "promotion_audit_admin_select" on public.promotion_audit
for select using (public.is_admin());

create or replace function public.audit_promotion_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  v_id text;
begin
  if tg_op = 'DELETE' then
    v_id := old.id;
  else
    v_id := new.id;
  end if;

  insert into public.promotion_audit (promotion_id, actor, action, payload)
  values (
    v_id,
    v_actor,
    tg_op,
    case
      when tg_op = 'DELETE' then to_jsonb(old)
      else to_jsonb(new)
    end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists audit_promotion_changes on public.promotions;
create trigger audit_promotion_changes
  after insert or update or delete on public.promotions
  for each row execute function public.audit_promotion_changes();

-- 5) RLS: borrado por agencia ----------------------------------------------
drop policy if exists "promotions_agency_delete_own" on public.promotions;
create policy "promotions_agency_delete_own" on public.promotions
for delete using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'agency' and p.active = true and p.agency_id = promotions.agency_id
  )
);

-- Nota:
-- - admin ya tiene "promotions_admin_all" (incluye delete).
-- - Las políticas de insert/update por agencia ya viven en rls.sql.
-- - El catálogo público sigue leyendo solo status = 'active'.
