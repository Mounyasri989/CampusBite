-- CampusBite Supabase setup. Run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null check (role in ('student','partner','admin')) default 'student',
  status text not null check (status in ('active','suspended')) default 'active',
  verification text not null check (verification in ('approved','pending','rejected')) default 'approved',
  "restaurantName" text not null default '',
  phone text not null default '',
  college text not null default 'RGUKT RK Valley',
  avatar text not null default '',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  restaurant text not null,
  category text not null default 'Meals',
  "originalPrice" numeric(10,2) not null check ("originalPrice" > 0),
  "dealPrice" numeric(10,2) not null check ("dealPrice" > 0),
  quantity integer not null check (quantity > 0),
  reserved integer not null default 0 check (reserved >= 0),
  "pickupBy" timestamptz not null,
  campus text not null default 'RGUKT RK Valley',
  image text default '',
  status text not null default 'active' check (status in ('active','soldout','expired','closed')),
  partner uuid references public.users(id) on delete set null,
  reservations jsonb not null default '[]'::jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  constraint deals_reserved_not_over_quantity check (reserved <= quantity)
);

create table if not exists public.group_orders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  restaurant text not null,
  partner uuid references public.users(id) on delete set null,
  campus text not null default 'RGUKT RK Valley',
  creator uuid references public.users(id) on delete set null,
  "creatorName" text default '',
  target numeric(10,2) not null default 1000,
  discount numeric(5,2) not null default 10,
  deadline timestamptz not null,
  status text not null default 'open' check (status in ('open','placed','confirmed','ready','completed','rejected','cancelled')),
  participants jsonb not null default '[]'::jsonb,
  items jsonb not null default '[]'::jsonb,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists users_email_idx on public.users (lower(email));
create index if not exists users_role_status_idx on public.users (role, status, verification);
create index if not exists deals_partner_idx on public.deals (partner);
create index if not exists deals_status_pickup_idx on public.deals (status, "pickupBy");
create index if not exists groups_partner_status_idx on public.group_orders (partner, status);
create index if not exists groups_creator_idx on public.group_orders (creator);
create index if not exists deals_reservations_gin_idx on public.deals using gin (reservations);
create index if not exists groups_participants_gin_idx on public.group_orders using gin (participants);

-- Backend uses the service-role key. Block direct client access by default;
-- the service role bypasses RLS. Never expose the service-role key in Vite.
alter table public.users enable row level security;
alter table public.deals enable row level security;
alter table public.group_orders enable row level security;

-- Atomic inventory decrement + reservation append prevents overselling.
create or replace function public.reserve_deal(
  p_deal_id uuid,
  p_user_id uuid,
  p_user_name text,
  p_quantity integer,
  p_code text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.deals%rowtype;
  r jsonb;
begin
  if p_quantity < 1 or p_quantity > 10 then
    raise exception 'Invalid quantity';
  end if;
  select * into d from public.deals where id = p_deal_id for update;
  if not found or d.status <> 'active' or d."pickupBy" <= now() then
    raise exception 'Deal is not available';
  end if;
  if d.quantity - d.reserved < p_quantity then
    raise exception 'Not enough portions left';
  end if;
  r := jsonb_build_object(
    '_id', gen_random_uuid(),
    'user', p_user_id,
    'userName', p_user_name,
    'quantity', p_quantity,
    'code', p_code,
    'status', 'reserved',
    'createdAt', now(),
    'updatedAt', now()
  );
  update public.deals
    set reserved = reserved + p_quantity,
        status = case when reserved + p_quantity >= quantity then 'soldout' else status end,
        reservations = reservations || jsonb_build_array(r),
        "updatedAt" = now()
    where id = p_deal_id;
  return jsonb_build_object('reservation_id', r->>'_id', 'code', p_code);
end;
$$;
revoke all on function public.reserve_deal(uuid,uuid,text,integer,text) from public, anon, authenticated;
grant execute on function public.reserve_deal(uuid,uuid,text,integer,text) to service_role;

-- Storage bucket for restaurant/food/profile images. Upload UI can use this bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campusbite-media', 'campusbite-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
