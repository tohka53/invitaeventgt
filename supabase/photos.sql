-- ============================================================
-- InvitaEventGT — Álbumes de fotos de invitados (Supabase / Postgres)
-- Autor: Miguel E. Cabrera
-- Ejecuta este archivo en: Supabase > SQL Editor > New query
-- Requiere haber ejecutado antes supabase/schema.sql
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.photo_albums (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id        uuid references public.events(id) on delete set null,
  slug            text unique not null check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  title           text not null,
  monogram        text not null default '',
  code_hash       text not null,
  expires_at      timestamptz not null default (now() + interval '1 month'),
  uploads_open    boolean not null default true,
  max_per_batch   int not null default 15 check (max_per_batch between 1 and 15),
  provider        text check (provider in ('google', 'onedrive')),
  provider_account text,
  folder_id       text,
  folder_name     text,
  folder_url      text,
  connected_at    timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists photo_albums_owner_idx on public.photo_albums(owner_id);
create index if not exists photo_albums_code_idx on public.photo_albums(code_hash);

create table if not exists public.photo_album_secrets (
  album_id      uuid primary key references public.photo_albums(id) on delete cascade,
  refresh_token text not null,
  updated_at    timestamptz not null default now()
);

create table if not exists public.photo_portal_sessions (
  token       uuid primary key default gen_random_uuid(),
  album_id    uuid not null references public.photo_albums(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
create index if not exists photo_sessions_album_idx on public.photo_portal_sessions(album_id);

create table if not exists public.photo_oauth_states (
  state       uuid primary key default gen_random_uuid(),
  album_id    uuid not null references public.photo_albums(id) on delete cascade,
  provider    text not null check (provider in ('google', 'onedrive')),
  created_at  timestamptz not null default now()
);

create table if not exists public.photo_batches (
  id          uuid primary key default gen_random_uuid(),
  album_id    uuid not null references public.photo_albums(id) on delete cascade,
  guest_name  text,
  expected    int not null check (expected between 1 and 15),
  ip          text,
  created_at  timestamptz not null default now()
);
create index if not exists photo_batches_album_idx on public.photo_batches(album_id);
create index if not exists photo_batches_ip_idx on public.photo_batches(ip, created_at);

create table if not exists public.photo_uploads (
  id            uuid primary key default gen_random_uuid(),
  album_id      uuid not null references public.photo_albums(id) on delete cascade,
  batch_id      uuid not null references public.photo_batches(id) on delete cascade,
  guest_name    text,
  storage_path  text unique not null,
  status        text not null default 'pending' check (status in ('pending', 'syncing', 'synced', 'failed')),
  attempts      int not null default 0,
  claimed_at    timestamptz,
  remote_id     text,
  last_error    text,
  created_at    timestamptz not null default now(),
  synced_at     timestamptz
);
create index if not exists photo_uploads_album_idx on public.photo_uploads(album_id, status);
create index if not exists photo_uploads_status_idx on public.photo_uploads(status, created_at);

create table if not exists public.photo_login_attempts (
  id          bigserial primary key,
  ip          text not null,
  ok          boolean not null,
  created_at  timestamptz not null default now()
);
create index if not exists photo_login_attempts_ip_idx on public.photo_login_attempts(ip, created_at);

alter table public.photo_albums          enable row level security;
alter table public.photo_album_secrets   enable row level security;
alter table public.photo_portal_sessions enable row level security;
alter table public.photo_oauth_states    enable row level security;
alter table public.photo_batches         enable row level security;
alter table public.photo_uploads         enable row level security;
alter table public.photo_login_attempts  enable row level security;

drop policy if exists photo_albums_owner_all on public.photo_albums;
create policy photo_albums_owner_all on public.photo_albums
  for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists photo_batches_owner_read on public.photo_batches;
create policy photo_batches_owner_read on public.photo_batches
  for select to authenticated
  using (exists (select 1 from public.photo_albums a where a.id = photo_batches.album_id and a.owner_id = auth.uid()));

drop policy if exists photo_uploads_owner_read on public.photo_uploads;
create policy photo_uploads_owner_read on public.photo_uploads
  for select to authenticated
  using (exists (select 1 from public.photo_albums a where a.id = photo_uploads.album_id and a.owner_id = auth.uid()));

create or replace function public.photo_hash(p_code text)
returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(coalesce(p_code, ''), 'sha256'), 'hex');
$$;

create or replace function public.photo_request_ip()
returns text
language sql stable as $$
  select coalesce(
    nullif(trim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1)), ''),
    'unknown'
  );
$$;

create or replace function public.photo_new_code()
returns text
language plpgsql volatile set search_path = public, extensions as $$
declare
  v text;
begin
  loop
    v := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
    exit when not exists (
      select 1 from public.photo_albums a
      where a.code_hash = public.photo_hash(v) and a.expires_at > now()
    );
  end loop;
  return v;
end $$;

create or replace function public.photo_session_album(p_token uuid)
returns uuid
language plpgsql stable security definer set search_path = public as $$
declare
  v_album uuid;
begin
  select s.album_id into v_album
  from public.photo_portal_sessions s
  join public.photo_albums a on a.id = s.album_id
  where s.token = p_token and s.expires_at > now() and a.expires_at > now();
  if v_album is null then
    raise exception 'invalid_session' using errcode = 'P0001';
  end if;
  return v_album;
end $$;

create or replace function public.photo_album_create(
  p_title text,
  p_monogram text,
  p_slug text,
  p_event_id uuid default null
)
returns table (album_id uuid, access_code text, valid_until timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid  uuid := auth.uid();
  v_code text;
  v_id   uuid;
  v_exp  timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  v_code := public.photo_new_code();
  insert into public.photo_albums (owner_id, event_id, slug, title, monogram, code_hash)
  values (v_uid, p_event_id, lower(trim(p_slug)), trim(p_title), upper(left(trim(coalesce(p_monogram, '')), 3)), public.photo_hash(v_code))
  returning photo_albums.id, photo_albums.expires_at into v_id, v_exp;
  return query select v_id, v_code, v_exp;
end $$;

create or replace function public.photo_album_regenerate_code(p_album uuid)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_code text;
begin
  if not exists (select 1 from public.photo_albums a where a.id = p_album and a.owner_id = auth.uid()) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  v_code := public.photo_new_code();
  update public.photo_albums set code_hash = public.photo_hash(v_code) where id = p_album;
  delete from public.photo_portal_sessions where album_id = p_album;
  return v_code;
end $$;

create or replace function public.photo_portal_login(p_code text)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_ip    text := public.photo_request_ip();
  v_album public.photo_albums;
  v_token uuid;
begin
  if (
    select count(*) from public.photo_login_attempts
    where ip = v_ip and not ok and created_at > now() - interval '15 minutes'
  ) >= 8 then
    raise exception 'too_many_attempts' using errcode = 'P0001';
  end if;

  select * into v_album
  from public.photo_albums a
  where a.code_hash = public.photo_hash(regexp_replace(coalesce(p_code, ''), '\D', '', 'g'))
    and a.expires_at > now()
  limit 1;

  insert into public.photo_login_attempts (ip, ok) values (v_ip, v_album.id is not null);

  if v_album.id is null then
    return null;
  end if;

  insert into public.photo_portal_sessions (album_id, expires_at)
  values (v_album.id, least(v_album.expires_at, now() + interval '7 days'))
  returning token into v_token;
  return v_token;
end $$;

create or replace function public.photo_portal_get(p_token uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_album uuid := public.photo_session_album(p_token);
  v_out   jsonb;
begin
  select jsonb_build_object(
    'id', a.id,
    'slug', a.slug,
    'title', a.title,
    'monogram', a.monogram,
    'expires_at', a.expires_at,
    'uploads_open', a.uploads_open,
    'max_per_batch', a.max_per_batch,
    'provider', a.provider,
    'provider_account', a.provider_account,
    'folder_name', a.folder_name,
    'folder_url', a.folder_url,
    'connected', a.connected_at is not null,
    'stats', jsonb_build_object(
      'photos',  (select count(*) from public.photo_uploads u where u.album_id = a.id),
      'synced',  (select count(*) from public.photo_uploads u where u.album_id = a.id and u.status = 'synced'),
      'pending', (select count(*) from public.photo_uploads u where u.album_id = a.id and u.status in ('pending', 'syncing')),
      'failed',  (select count(*) from public.photo_uploads u where u.album_id = a.id and u.status = 'failed'),
      'guests',  (
        select count(distinct coalesce(nullif(lower(trim(b.guest_name)), ''), b.id::text))
        from public.photo_batches b
        where b.album_id = a.id
          and exists (select 1 from public.photo_uploads u where u.batch_id = b.id)
      )
    )
  ) into v_out
  from public.photo_albums a
  where a.id = v_album;
  return v_out;
end $$;

create or replace function public.photo_portal_set_open(p_token uuid, p_open boolean)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.photo_albums set uploads_open = coalesce(p_open, false)
  where id = public.photo_session_album(p_token);
end $$;

create or replace function public.photo_portal_disconnect(p_token uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_album uuid := public.photo_session_album(p_token);
begin
  delete from public.photo_album_secrets where album_id = v_album;
  update public.photo_albums
  set provider = null, provider_account = null, folder_id = null, folder_name = null, folder_url = null, connected_at = null
  where id = v_album;
  update public.photo_uploads set status = 'pending', claimed_at = null
  where album_id = v_album and status = 'syncing';
end $$;

create or replace function public.photo_portal_logout(p_token uuid)
returns void
language sql security definer set search_path = public as $$
  delete from public.photo_portal_sessions where token = p_token;
$$;

create or replace function public.photo_album_public(p_slug text)
returns table (album_id uuid, title text, monogram text, is_open boolean, max_per_batch int)
language sql stable security definer set search_path = public as $$
  select a.id, a.title, a.monogram, (a.uploads_open and a.expires_at > now()), a.max_per_batch
  from public.photo_albums a
  where a.slug = lower(trim(p_slug))
  limit 1;
$$;

create or replace function public.photo_start_batch(p_slug text, p_count int, p_guest text default null)
returns table (batch_id uuid, album_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_ip    text := public.photo_request_ip();
  v_album public.photo_albums;
  v_batch uuid;
begin
  select * into v_album from public.photo_albums a where a.slug = lower(trim(p_slug));
  if v_album.id is null or not v_album.uploads_open or v_album.expires_at <= now() then
    raise exception 'album_closed' using errcode = 'P0001';
  end if;
  if p_count is null or p_count < 1 or p_count > v_album.max_per_batch then
    raise exception 'invalid_count' using errcode = 'P0001';
  end if;
  if (
    select count(*) from public.photo_batches b
    where b.ip = v_ip and b.created_at > now() - interval '1 hour'
  ) >= 40 then
    raise exception 'too_many_batches' using errcode = 'P0001';
  end if;
  insert into public.photo_batches (album_id, guest_name, expected, ip)
  values (v_album.id, nullif(left(trim(coalesce(p_guest, '')), 60), ''), p_count, v_ip)
  returning id into v_batch;
  return query select v_batch, v_album.id;
end $$;

create or replace function public.photo_can_upload(p_name text)
returns boolean
language plpgsql stable security definer set search_path = public, storage as $$
declare
  v_parts text[] := string_to_array(coalesce(p_name, ''), '/');
  v_batch public.photo_batches;
  v_count int;
begin
  if coalesce(array_length(v_parts, 1), 0) <> 3 then
    return false;
  end if;
  select * into v_batch
  from public.photo_batches b
  where b.id::text = v_parts[2]
    and b.album_id::text = v_parts[1]
    and b.created_at > now() - interval '2 hours';
  if v_batch.id is null then
    return false;
  end if;
  if not exists (
    select 1 from public.photo_albums a
    where a.id = v_batch.album_id and a.uploads_open and a.expires_at > now()
  ) then
    return false;
  end if;
  select count(*) into v_count
  from storage.objects o
  where o.bucket_id = 'event-photos'
    and o.name like v_parts[1] || '/' || v_parts[2] || '/%';
  return v_count < v_batch.expected;
end $$;

create or replace function public.photo_register_upload(p_batch uuid, p_path text)
returns void
language plpgsql security definer set search_path = public, storage as $$
declare
  v_batch public.photo_batches;
begin
  select * into v_batch from public.photo_batches b where b.id = p_batch;
  if v_batch.id is null or p_path not like v_batch.album_id::text || '/' || v_batch.id::text || '/%' then
    raise exception 'invalid_upload' using errcode = 'P0001';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'event-photos' and o.name = p_path) then
    raise exception 'object_missing' using errcode = 'P0001';
  end if;
  insert into public.photo_uploads (album_id, batch_id, guest_name, storage_path)
  values (v_batch.album_id, v_batch.id, v_batch.guest_name, p_path)
  on conflict (storage_path) do nothing;
end $$;

create or replace function public.photo_claim_uploads(p_limit int default 25)
returns setof public.photo_uploads
language sql volatile security definer set search_path = public as $$
  update public.photo_uploads u
  set status = 'syncing', claimed_at = now()
  where u.id in (
    select x.id
    from public.photo_uploads x
    join public.photo_albums a on a.id = x.album_id
    where a.connected_at is not null
      and a.folder_id is not null
      and (x.status = 'pending' or (x.status = 'syncing' and x.claimed_at < now() - interval '10 minutes'))
    order by x.created_at
    limit greatest(1, least(coalesce(p_limit, 25), 100))
    for update of x skip locked
  )
  returning u.*;
$$;

create or replace function public.photo_cleanup()
returns void
language sql security definer set search_path = public as $$
  delete from public.photo_portal_sessions where expires_at < now();
  delete from public.photo_oauth_states where created_at < now() - interval '1 hour';
  delete from public.photo_login_attempts where created_at < now() - interval '1 day';
$$;

revoke all on function public.photo_hash(text) from public, anon, authenticated;
revoke all on function public.photo_new_code() from public, anon, authenticated;
revoke all on function public.photo_session_album(uuid) from public, anon, authenticated;
revoke all on function public.photo_claim_uploads(int) from public, anon, authenticated;
revoke all on function public.photo_cleanup() from public, anon, authenticated;
revoke all on function public.photo_album_create(text, text, text, uuid) from public, anon;
revoke all on function public.photo_album_regenerate_code(uuid) from public, anon;

grant execute on function public.photo_session_album(uuid) to service_role;
grant execute on function public.photo_claim_uploads(int) to service_role;
grant execute on function public.photo_cleanup() to service_role;
grant execute on function public.photo_album_create(text, text, text, uuid) to authenticated;
grant execute on function public.photo_album_regenerate_code(uuid) to authenticated;
grant execute on function public.photo_portal_login(text) to anon, authenticated;
grant execute on function public.photo_portal_get(uuid) to anon, authenticated;
grant execute on function public.photo_portal_set_open(uuid, boolean) to anon, authenticated;
grant execute on function public.photo_portal_disconnect(uuid) to anon, authenticated;
grant execute on function public.photo_portal_logout(uuid) to anon, authenticated;
grant execute on function public.photo_album_public(text) to anon, authenticated;
grant execute on function public.photo_start_batch(text, int, text) to anon, authenticated;
grant execute on function public.photo_can_upload(text) to anon, authenticated;
grant execute on function public.photo_register_upload(uuid, text) to anon, authenticated;
grant execute on function public.photo_request_ip() to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', false, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists event_photos_guest_insert on storage.objects;
create policy event_photos_guest_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'event-photos' and public.photo_can_upload(name));

drop policy if exists event_photos_owner_read on storage.objects;
create policy event_photos_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'event-photos'
    and exists (
      select 1 from public.photo_albums a
      where a.id::text = split_part(name, '/', 1) and a.owner_id = auth.uid()
    )
  );
