-- ============================================================
-- InvitaEventGT — Tareas programadas del álbum de fotos
-- Autor: Miguel E. Cabrera
-- Ejecuta este archivo después de supabase/photos.sql
-- ============================================================

create extension if not exists pg_cron with schema pg_catalog;

select cron.unschedule(jobname)
from cron.job
where jobname in ('photos-sync', 'photos-cleanup');

select cron.schedule(
  'photos-cleanup',
  '17 4 * * *',
  $$ select public.photo_cleanup(); $$
);
