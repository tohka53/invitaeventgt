-- ============================================================
-- InvitaEventGT — Fecha de la boda en los álbumes de fotos
-- Autor: Miguel E. Cabrera
-- Ejecuta este archivo en: Supabase > SQL Editor > New query
-- ============================================================

alter table public.photo_albums add column if not exists event_date date;

drop function if exists public.photo_album_create(text, text, text, uuid);
drop function if exists public.photo_album_public(text);

create or replace function public.photo_album_create(
  p_title text,
  p_monogram text,
  p_slug text,
  p_event_id uuid default null,
  p_event_date date default null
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
  insert into public.photo_albums (owner_id, event_id, slug, title, monogram, event_date, code_hash)
  values (v_uid, p_event_id, lower(trim(p_slug)), trim(p_title), upper(left(trim(coalesce(p_monogram, '')), 3)), p_event_date, public.photo_hash(v_code))
  returning photo_albums.id, photo_albums.expires_at into v_id, v_exp;
  return query select v_id, v_code, v_exp;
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
    'event_date', a.event_date,
    'expires_at', a.expires_at,
    'uploads_open', a.uploads_open,
    'max_per_batch', a.max_per_batch,
    'provider', a.provider,
    'provider_account', a.provider_account,
    'folder_name', a.folder_name,
    'folder_url', a.folder_url,
    'connected', a.connected_at is not null,
    'stats', jsonb_build_object(
      'photos',  (select count(*) from public.photo_uploads u where u.album_id = a.id and u.status = 'done'),
      'failed',  (select count(*) from public.photo_uploads u where u.album_id = a.id and u.status = 'failed'),
      'guests',  (
        select count(distinct coalesce(nullif(lower(trim(b.guest_name)), ''), b.id::text))
        from public.photo_batches b
        where b.album_id = a.id
          and exists (select 1 from public.photo_uploads u where u.batch_id = b.id and u.status = 'done')
      )
    )
  ) into v_out
  from public.photo_albums a
  where a.id = v_album;
  return v_out;
end $$;

create or replace function public.photo_album_public(p_slug text)
returns table (album_id uuid, title text, monogram text, event_date date, is_open boolean, is_ready boolean, max_per_batch int)
language sql stable security definer set search_path = public as $$
  select a.id, a.title, a.monogram, a.event_date, (a.uploads_open and a.expires_at > now()),
         (a.connected_at is not null and a.folder_id is not null), a.max_per_batch
  from public.photo_albums a
  where a.slug = lower(trim(p_slug))
  limit 1;
$$;

revoke all on function public.photo_album_create(text, text, text, uuid, date) from public, anon;
grant execute on function public.photo_album_create(text, text, text, uuid, date) to authenticated;
grant execute on function public.photo_album_public(text) to anon, authenticated;

update public.photo_albums set event_date = date '2027-01-03' where slug = 'vivi-wilson';
