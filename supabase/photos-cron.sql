-- ============================================================
-- InvitaEventGT — Tareas programadas del álbum de fotos
-- Autor: Miguel E. Cabrera
-- Ejecuta este archivo DESPUÉS de desplegar la Edge Function photos-sync
-- ============================================================

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.unschedule(jobname)
from cron.job
where jobname in ('photos-sync', 'photos-cleanup');

select cron.schedule(
  'photos-sync',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://vabjytlxjbvgktnzhybo.supabase.co/functions/v1/photos-sync',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'photos-cleanup',
  '17 4 * * *',
  $$ select public.photo_cleanup(); $$
);
