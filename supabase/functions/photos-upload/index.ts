import {
  admin,
  CHUNK_SIZE,
  cors,
  json,
  Provider,
  putChunk,
  refreshAccess,
  startSession,
} from '../_shared/photos.ts';

const db = admin();
const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

function safeName(guest: string | null, original: string, ext: string): string {
  const who = (guest ?? 'Invitado').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Invitado';
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  const base = original.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40);
  return `${who} ${stamp}${base ? ' ' + base : ''}.${ext}`;
}

function extFor(type: string): string {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  if (type === 'image/heic') return 'heic';
  if (type === 'image/heif') return 'heif';
  return 'jpg';
}

async function accessFor(albumId: string, provider: Provider): Promise<string> {
  const { data: secret } = await db
    .from('photo_album_secrets')
    .select('refresh_token')
    .eq('album_id', albumId)
    .single();
  if (!secret?.refresh_token) throw new Error('album_not_ready');
  try {
    const t = await refreshAccess(provider, secret.refresh_token);
    if (t.refresh_token && t.refresh_token !== secret.refresh_token) {
      await db
        .from('photo_album_secrets')
        .update({ refresh_token: t.refresh_token, updated_at: new Date().toISOString() })
        .eq('album_id', albumId);
    }
    return t.access_token;
  } catch (e) {
    if (String(e).includes('invalid_grant')) {
      await db.from('photo_albums').update({ connected_at: null }).eq('id', albumId);
      throw new Error('album_not_ready');
    }
    throw e;
  }
}

async function start(req: Request): Promise<Response> {
  const body = await req.json().catch(() => ({}));
  const size = Number(body.size);
  const type = ALLOWED.includes(body.type) ? String(body.type) : 'image/jpeg';
  if (!body.batch_id || !Number.isFinite(size) || size <= 0 || size > MAX_BYTES) {
    return json({ error: 'invalid_file' }, 400);
  }

  const { data: batch } = await db
    .from('photo_batches')
    .select('id, album_id, guest_name, expected, created_at')
    .eq('id', body.batch_id)
    .gt('created_at', new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString())
    .maybeSingle();
  if (!batch) return json({ error: 'invalid_batch' }, 400);

  const { count } = await db
    .from('photo_uploads')
    .select('id', { count: 'exact', head: true })
    .eq('batch_id', batch.id);
  if ((count ?? 0) >= batch.expected) return json({ error: 'invalid_count' }, 400);

  const { data: album } = await db
    .from('photo_albums')
    .select('id, provider, folder_id, connected_at, uploads_open, expires_at')
    .eq('id', batch.album_id)
    .single();
  if (!album || !album.uploads_open || new Date(album.expires_at).getTime() <= Date.now()) {
    return json({ error: 'album_closed' }, 409);
  }
  if (!album.provider || !album.folder_id || !album.connected_at) return json({ error: 'album_not_ready' }, 409);

  try {
    const provider = album.provider as Provider;
    const token = await accessFor(album.id, provider);
    const name = safeName(batch.guest_name, String(body.name ?? ''), extFor(type));
    const sessionUri = await startSession(provider, token, album.folder_id, name, size, type);
    const { data: row, error } = await db
      .from('photo_uploads')
      .insert({
        album_id: album.id,
        batch_id: batch.id,
        guest_name: batch.guest_name,
        file_name: name,
        size_bytes: size,
        provider,
        session_uri: sessionUri,
      })
      .select('id')
      .single();
    if (error || !row) throw error ?? new Error('insert_failed');
    return json({ upload_id: row.id, chunk_size: CHUNK_SIZE });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    console.error('photos_upload_start', msg);
    return json({ error: msg.includes('album_not_ready') ? 'album_not_ready' : 'start_failed' }, msg.includes('album_not_ready') ? 409 : 502);
  }
}

async function chunk(req: Request, url: URL): Promise<Response> {
  const uploadId = url.searchParams.get('upload_id') ?? '';
  const offset = Number(url.searchParams.get('offset'));
  if (!uploadId || !Number.isFinite(offset) || offset < 0) return json({ error: 'invalid_chunk' }, 400);

  const { data: up } = await db
    .from('photo_uploads')
    .select('id, provider, session_uri, size_bytes, status')
    .eq('id', uploadId)
    .maybeSingle();
  if (!up || up.status !== 'uploading' || !up.session_uri) return json({ error: 'invalid_upload' }, 404);

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > CHUNK_SIZE || offset + bytes.byteLength > up.size_bytes) {
    return json({ error: 'invalid_chunk' }, 400);
  }

  try {
    const r = await putChunk(up.provider as Provider, up.session_uri, bytes, offset, Number(up.size_bytes));
    if (r.done) {
      await db
        .from('photo_uploads')
        .update({ status: 'done', remote_id: r.remoteId ?? null, session_uri: null, completed_at: new Date().toISOString() })
        .eq('id', up.id);
    }
    return json({ done: r.done, next: r.next });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 500);
    console.error('photos_upload_chunk', msg);
    if (/chunk_error: (404|410)/.test(msg)) {
      await db.from('photo_uploads').update({ status: 'failed', session_uri: null, last_error: msg }).eq('id', up.id);
    } else {
      await db.from('photo_uploads').update({ last_error: msg }).eq('id', up.id);
    }
    return json({ error: 'chunk_failed' }, 502);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'not_found' }, 404);
  const url = new URL(req.url);
  if (url.searchParams.has('upload_id')) return chunk(req, url);
  return start(req);
});
