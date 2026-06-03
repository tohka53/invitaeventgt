-- ============================================================
-- InvitaEventGT — Esquema de base de datos (Supabase / Postgres)
-- Ejecuta este archivo en: Supabase > SQL Editor > New query
-- ============================================================

-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- EVENTS: cada invitación de un cliente
-- ------------------------------------------------------------
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users(id) on delete cascade,
  slug         text unique not null,
  preset_id    text not null,
  category     text not null check (category in ('boda','cumpleanos','otros')),
  title        text not null,
  subtitle     text,
  hosts        text,
  message      text,
  event_date   timestamptz not null,
  rsvp_deadline text,
  hero_image   text,
  venue_name   text,
  venue_address text,
  venue_city   text,
  map_url      text,
  map_embed    text,
  itinerary    jsonb default '[]'::jsonb,
  gallery      jsonb default '[]'::jsonb,
  music        jsonb,
  social       jsonb,
  hashtag      text,
  gifts        jsonb default '[]'::jsonb,
  dress_code   text,
  show_gallery boolean default true,
  show_map     boolean default true,
  show_rsvp    boolean default true,
  show_countdown boolean default true,
  show_gifts   boolean default false,
  theme_override jsonb,
  client_name  text,
  client_phone text,
  package_id   text,
  status       text not null default 'draft' check (status in ('draft','active','archived')),
  created_at   timestamptz not null default now()
);

create index if not exists events_owner_idx on public.events(owner_id);
create index if not exists events_slug_idx  on public.events(slug);

-- ------------------------------------------------------------
-- GUESTS: lista de invitados de un evento
-- ------------------------------------------------------------
create table if not exists public.guests (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.events(id) on delete cascade,
  name         text not null,
  email        text,
  phone        text,
  invited_seats int not null default 1,
  group_name   text,
  notes        text,
  created_at   timestamptz not null default now()
);
create index if not exists guests_event_idx on public.guests(event_id);

-- ------------------------------------------------------------
-- RSVPS: confirmaciones de asistencia
-- ------------------------------------------------------------
create table if not exists public.rsvps (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.events(id) on delete cascade,
  guest_id     uuid references public.guests(id) on delete set null,
  name         text not null,
  email        text,
  phone        text,
  attending    boolean not null default true,
  party_size   int not null default 1,
  dietary      text,
  message      text,
  created_at   timestamptz not null default now()
);
create index if not exists rsvps_event_idx on public.rsvps(event_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.events enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps  enable row level security;

-- EVENTS ---------------------------------------------------
-- Lectura pública SOLO de eventos activos (página del invitado)
drop policy if exists events_public_read on public.events;
create policy events_public_read on public.events
  for select using (status = 'active');

-- El dueño puede ver todos los suyos (incluye borradores)
drop policy if exists events_owner_read on public.events;
create policy events_owner_read on public.events
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists events_owner_insert on public.events;
create policy events_owner_insert on public.events
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists events_owner_update on public.events;
create policy events_owner_update on public.events
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists events_owner_delete on public.events;
create policy events_owner_delete on public.events
  for delete to authenticated using (owner_id = auth.uid());

-- GUESTS (solo el dueño del evento) ------------------------
drop policy if exists guests_owner_all on public.guests;
create policy guests_owner_all on public.guests
  for all to authenticated
  using (exists (select 1 from public.events e where e.id = guests.event_id and e.owner_id = auth.uid()))
  with check (exists (select 1 from public.events e where e.id = guests.event_id and e.owner_id = auth.uid()));

-- RSVPS ----------------------------------------------------
-- Cualquiera (anónimo) puede confirmar, pero solo en eventos activos
drop policy if exists rsvps_public_insert on public.rsvps;
create policy rsvps_public_insert on public.rsvps
  for insert to anon, authenticated
  with check (exists (select 1 from public.events e where e.id = rsvps.event_id and e.status = 'active'));

-- Solo el dueño del evento lee / borra confirmaciones
drop policy if exists rsvps_owner_read on public.rsvps;
create policy rsvps_owner_read on public.rsvps
  for select to authenticated
  using (exists (select 1 from public.events e where e.id = rsvps.event_id and e.owner_id = auth.uid()));

drop policy if exists rsvps_owner_delete on public.rsvps;
create policy rsvps_owner_delete on public.rsvps
  for delete to authenticated
  using (exists (select 1 from public.events e where e.id = rsvps.event_id and e.owner_id = auth.uid()));

-- ============================================================
-- TEMPLATE_SHARES: códigos para mostrar plantillas a clientes (48h)
-- ============================================================
create table if not exists public.template_shares (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  code        text unique not null,
  label       text,
  preset_ids  jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
create index if not exists shares_code_idx  on public.template_shares(code);
create index if not exists shares_owner_idx on public.template_shares(owner_id);

alter table public.template_shares enable row level security;

-- Solo el dueño gestiona sus muestras. El público NO puede leer la tabla
-- directamente (los códigos no se pueden listar); se valida vía la función RPC.
drop policy if exists shares_owner_all on public.template_shares;
create policy shares_owner_all on public.template_shares
  for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Función segura: valida un código y devuelve las plantillas si no ha expirado.
-- SECURITY DEFINER permite leer la tabla sin exponerla al público.
create or replace function public.get_template_share(p_code text)
returns table (preset_ids jsonb, expires_at timestamptz, label text)
language sql security definer set search_path = public as $$
  select s.preset_ids, s.expires_at, s.label
  from public.template_shares s
  where s.code = p_code and s.expires_at > now()
  limit 1;
$$;

grant execute on function public.get_template_share(text) to anon, authenticated;

-- ============================================================
-- LISTO. Crea tu usuario admin en: Authentication > Users > Add user
-- ============================================================
