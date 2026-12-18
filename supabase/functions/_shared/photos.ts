import { createClient, SupabaseClient } from 'npm:@supabase/supabase-js@2';

export type Provider = 'google' | 'onedrive';

export const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
export const APP_URL = (Deno.env.get('APP_URL') ?? '').replace(/\/+$/, '');
export const CALLBACK_URL = `${SB_URL}/functions/v1/photos-oauth/callback`;
export const BUCKET = 'event-photos';

export function admin(): SupabaseClient {
  return createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const cors: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

interface ProviderConfig {
  authUrl: string;
  tokenUrl: string;
  scope: string;
  clientId: string;
  clientSecret: string;
  authParams: Record<string, string>;
}

export function providerConfig(p: Provider): ProviderConfig | null {
  if (p === 'google') {
    const clientId = Deno.env.get('GOOGLE_CLIENT_ID') ?? '';
    const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '';
    if (!clientId || !clientSecret) return null;
    return {
      authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenUrl: 'https://oauth2.googleapis.com/token',
      scope: 'openid email https://www.googleapis.com/auth/drive.file',
      clientId,
      clientSecret,
      authParams: { access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true' },
    };
  }
  const clientId = Deno.env.get('MS_CLIENT_ID') ?? '';
  const clientSecret = Deno.env.get('MS_CLIENT_SECRET') ?? '';
  if (!clientId || !clientSecret) return null;
  return {
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scope: 'offline_access User.Read Files.ReadWrite',
    clientId,
    clientSecret,
    authParams: { prompt: 'select_account' },
  };
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  expires_in?: number;
}

export async function tokenRequest(p: Provider, params: Record<string, string>): Promise<TokenResponse> {
  const cfg = providerConfig(p);
  if (!cfg) throw new Error('provider_not_configured');
  const body = new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret, ...params });
  if (p === 'onedrive') body.set('scope', cfg.scope);
  const res = await fetch(cfg.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`token_error: ${data.error ?? res.status} ${data.error_description ?? ''}`.trim());
  }
  return data as TokenResponse;
}

export function refreshAccess(p: Provider, refreshToken: string): Promise<TokenResponse> {
  return tokenRequest(p, { grant_type: 'refresh_token', refresh_token: refreshToken });
}

export async function createFolder(p: Provider, accessToken: string, name: string): Promise<{ id: string; name: string; url: string }> {
  if (p === 'google') {
    const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder' }),
    });
    const d = await res.json();
    if (!res.ok) throw new Error(`drive_folder_error: ${res.status} ${d?.error?.message ?? ''}`);
    return { id: d.id, name: d.name, url: d.webViewLink };
  }
  const res = await fetch('https://graph.microsoft.com/v1.0/me/drive/root/children', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'rename' }),
  });
  const d = await res.json();
  if (!res.ok) throw new Error(`onedrive_folder_error: ${res.status} ${d?.error?.message ?? ''}`);
  return { id: d.id, name: d.name, url: d.webUrl };
}

export async function uploadFile(
  p: Provider,
  accessToken: string,
  folderId: string,
  name: string,
  blob: Blob,
): Promise<string> {
  const type = blob.type || 'image/jpeg';
  if (p === 'google') {
    const init = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': type,
        'X-Upload-Content-Length': String(blob.size),
      },
      body: JSON.stringify({ name, parents: [folderId] }),
    });
    const location = init.headers.get('Location');
    if (!init.ok || !location) {
      const t = await init.text();
      throw new Error(`drive_init_error: ${init.status} ${t.slice(0, 200)}`);
    }
    const put = await fetch(location, { method: 'PUT', headers: { 'Content-Type': type }, body: blob });
    const d = await put.json().catch(() => ({}));
    if (!put.ok || !d.id) throw new Error(`drive_upload_error: ${put.status} ${d?.error?.message ?? ''}`);
    return d.id;
  }
  const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(folderId)}:/${encodeURIComponent(name)}:/content?@microsoft.graph.conflictBehavior=rename`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': type },
    body: blob,
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || !d.id) throw new Error(`onedrive_upload_error: ${res.status} ${d?.error?.message ?? ''}`);
  return d.id;
}

export async function accountName(p: Provider, t: TokenResponse): Promise<string | null> {
  if (p === 'google') {
    const part = t.id_token?.split('.')[1];
    if (!part) return null;
    try {
      const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
      return payload.email ?? null;
    } catch {
      return null;
    }
  }
  const res = await fetch('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName', {
    headers: { Authorization: `Bearer ${t.access_token}` },
  });
  if (!res.ok) return null;
  const d = await res.json();
  return d.mail ?? d.userPrincipalName ?? null;
}
