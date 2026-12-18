import { admin, BUCKET, cors, json, Provider, refreshAccess, uploadFile } from '../_shared/photos.ts';

const db = admin();

interface UploadRow {
  id: string;
  album_id: string;
  storage_path: string;
  guest_name: string | null;
  attempts: number;
  created_at: string;
}

interface AlbumCtx {
  provider: Provider;
  folderId: string;
  accessToken: string;
}

function fileName(row: UploadRow, blob: Blob): string {
  const ext = blob.type === 'image/png' ? 'png'
    : blob.type === 'image/webp' ? 'webp'
    : blob.type === 'image/heic' || blob.type === 'image/heif' ? 'heic'
    : 'jpg';
  const guest = (row.guest_name ?? 'Invitado').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Invitado';
  const d = new Date(row.created_at);
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
  return `${guest} ${stamp} ${row.id.slice(0, 6)}.${ext}`;
}

async function albumContext(albumId: string): Promise<AlbumCtx> {
  const { data: album } = await db
    .from('photo_albums')
    .select('provider, folder_id, connected_at')
    .eq('id', albumId)
    .single();
  if (!album?.provider || !album.folder_id || !album.connected_at) throw new Error('album_not_connected');

  const { data: secret } = await db
    .from('photo_album_secrets')
    .select('refresh_token')
    .eq('album_id', albumId)
    .single();
  if (!secret?.refresh_token) throw new Error('missing_refresh_token');

  try {
    const t = await refreshAccess(album.provider as Provider, secret.refresh_token);
    if (t.refresh_token && t.refresh_token !== secret.refresh_token) {
      await db
        .from('photo_album_secrets')
        .update({ refresh_token: t.refresh_token, updated_at: new Date().toISOString() })
        .eq('album_id', albumId);
    }
    return { provider: album.provider as Provider, folderId: album.folder_id, accessToken: t.access_token };
  } catch (e) {
    if (String(e).includes('invalid_grant')) {
      await db.from('photo_albums').update({ connected_at: null }).eq('id', albumId);
    }
    throw e;
  }
}

async function run(): Promise<Record<string, number>> {
  const { data, error } = await db.rpc('photo_claim_uploads', { p_limit: 25 });
  if (error) throw error;
  const rows = (data ?? []) as UploadRow[];
  const summary = { claimed: rows.length, synced: 0, failed: 0, retried: 0 };
  const contexts = new Map<string, AlbumCtx | Error>();

  for (const row of rows) {
    let ctx = contexts.get(row.album_id);
    if (!ctx) {
      try {
        ctx = await albumContext(row.album_id);
      } catch (e) {
        ctx = e instanceof Error ? e : new Error(String(e));
      }
      contexts.set(row.album_id, ctx);
    }

    if (ctx instanceof Error) {
      await db
        .from('photo_uploads')
        .update({ status: 'pending', claimed_at: null, last_error: ctx.message.slice(0, 500) })
        .eq('id', row.id);
      summary.retried++;
      continue;
    }

    try {
      const { data: blob, error: dlErr } = await db.storage.from(BUCKET).download(row.storage_path);
      if (dlErr || !blob) throw new Error(`download_error: ${dlErr?.message ?? 'empty'}`);
      const remoteId = await uploadFile(ctx.provider, ctx.accessToken, ctx.folderId, fileName(row, blob), blob);
      await db
        .from('photo_uploads')
        .update({ status: 'synced', remote_id: remoteId, synced_at: new Date().toISOString(), last_error: null, claimed_at: null })
        .eq('id', row.id);
      await db.storage.from(BUCKET).remove([row.storage_path]);
      summary.synced++;
    } catch (e) {
      const attempts = row.attempts + 1;
      await db
        .from('photo_uploads')
        .update({
          status: attempts >= 5 ? 'failed' : 'pending',
          attempts,
          claimed_at: null,
          last_error: String(e).slice(0, 500),
        })
        .eq('id', row.id);
      if (attempts >= 5) summary.failed++;
      else summary.retried++;
    }
  }
  return summary;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    return json(await run());
  } catch (e) {
    console.error('photos_sync', e);
    return json({ error: String(e) }, 500);
  }
});
