import {
  accountName,
  admin,
  APP_URL,
  CALLBACK_URL,
  cors,
  createFolder,
  json,
  Provider,
  providerConfig,
  tokenRequest,
} from '../_shared/photos.ts';

const db = admin();

function backToPanel(query: Record<string, string>): Response {
  const target = new URL(`${APP_URL || 'https://localhost'}/fotos/panel`);
  for (const [k, v] of Object.entries(query)) target.searchParams.set(k, v);
  return new Response(null, { status: 302, headers: { Location: target.toString() } });
}

async function start(req: Request): Promise<Response> {
  const body = await req.json().catch(() => ({}));
  const provider = body.provider as Provider;
  if (provider !== 'google' && provider !== 'onedrive') return json({ error: 'invalid_provider' }, 400);

  const cfg = providerConfig(provider);
  if (!cfg || !APP_URL) return json({ error: 'not_configured' }, 503);

  const { data: albumId, error } = await db.rpc('photo_session_album', { p_token: body.token });
  if (error || !albumId) return json({ error: 'invalid_session' }, 401);

  const { data: st, error: stErr } = await db
    .from('photo_oauth_states')
    .insert({ album_id: albumId, provider })
    .select('state')
    .single();
  if (stErr || !st) return json({ error: 'state_error' }, 500);

  const url = new URL(cfg.authUrl);
  url.searchParams.set('client_id', cfg.clientId);
  url.searchParams.set('redirect_uri', CALLBACK_URL);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', cfg.scope);
  url.searchParams.set('state', st.state);
  for (const [k, v] of Object.entries(cfg.authParams)) url.searchParams.set(k, v);
  return json({ url: url.toString() });
}

async function callback(req: Request): Promise<Response> {
  const q = new URL(req.url).searchParams;
  const state = q.get('state') ?? '';
  const code = q.get('code') ?? '';
  if (q.get('error')) return backToPanel({ error: 'denied' });
  if (!state || !code) return backToPanel({ error: 'invalid_request' });

  const { data: st } = await db
    .from('photo_oauth_states')
    .delete()
    .eq('state', state)
    .gt('created_at', new Date(Date.now() - 15 * 60 * 1000).toISOString())
    .select('album_id, provider')
    .maybeSingle();
  if (!st) return backToPanel({ error: 'expired' });

  const provider = st.provider as Provider;
  try {
    const tokens = await tokenRequest(provider, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: CALLBACK_URL,
    });
    if (!tokens.refresh_token) throw new Error('no_refresh_token');

    const { data: album } = await db.from('photo_albums').select('title').eq('id', st.album_id).single();
    const folder = await createFolder(provider, tokens.access_token, `Fotos — ${album?.title ?? 'Boda'}`);
    const account = await accountName(provider, tokens);

    const { error: secErr } = await db
      .from('photo_album_secrets')
      .upsert({ album_id: st.album_id, refresh_token: tokens.refresh_token, updated_at: new Date().toISOString() });
    if (secErr) throw secErr;

    const { error: upErr } = await db
      .from('photo_albums')
      .update({
        provider,
        provider_account: account,
        folder_id: folder.id,
        folder_name: folder.name,
        folder_url: folder.url,
        connected_at: new Date().toISOString(),
      })
      .eq('id', st.album_id);
    if (upErr) throw upErr;

    await db
      .from('photo_uploads')
      .update({ status: 'pending', attempts: 0, claimed_at: null, last_error: null })
      .eq('album_id', st.album_id)
      .in('status', ['failed', 'syncing']);

    fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/photos-sync`, { method: 'POST' }).catch(() => {});
    return backToPanel({ conectado: provider });
  } catch (e) {
    console.error('oauth_callback', e);
    return backToPanel({ error: 'connect_failed' });
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const path = new URL(req.url).pathname;
  if (req.method === 'GET' && path.endsWith('/callback')) return callback(req);
  if (req.method === 'POST') return start(req);
  return json({ error: 'not_found' }, 404);
});
