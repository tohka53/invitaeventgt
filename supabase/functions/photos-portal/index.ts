import { admin, BUCKET, cors, json } from '../_shared/photos.ts';

const db = admin();
const PAGE = 60;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'not_found' }, 404);

  const body = await req.json().catch(() => ({}));
  const { data: albumId, error } = await db.rpc('photo_session_album', { p_token: body.token });
  if (error || !albumId) return json({ error: 'invalid_session' }, 401);

  const offset = Math.max(0, Number(body.offset) || 0);
  const { data: rows, count, error: listErr } = await db
    .from('photo_uploads')
    .select('id, storage_path, guest_name, created_at, status', { count: 'exact' })
    .eq('album_id', albumId)
    .neq('status', 'synced')
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE - 1);
  if (listErr) return json({ error: 'list_error' }, 500);

  const paths = (rows ?? []).map((r) => r.storage_path);
  const signed = paths.length
    ? (await db.storage.from(BUCKET).createSignedUrls(paths, 3600, { download: true })).data ?? []
    : [];
  const byPath = new Map(signed.map((s) => [s.path, s.signedUrl]));

  return json({
    total: count ?? 0,
    items: (rows ?? []).map((r) => ({
      id: r.id,
      guest_name: r.guest_name,
      created_at: r.created_at,
      status: r.status,
      url: byPath.get(r.storage_path) ?? null,
    })),
  });
});
