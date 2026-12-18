import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { environment } from '../../environments/environment';

export type PhotoProvider = 'google' | 'onedrive';

export interface PhotoAlbumPublic {
  album_id: string;
  title: string;
  monogram: string;
  event_date: string | null;
  is_open: boolean;
  is_ready: boolean;
  max_per_batch: number;
}

export interface PortalStats {
  photos: number;
  failed: number;
  guests: number;
}

export interface PortalAlbum {
  id: string;
  slug: string;
  title: string;
  monogram: string;
  event_date: string | null;
  expires_at: string;
  uploads_open: boolean;
  max_per_batch: number;
  provider: PhotoProvider | null;
  provider_account: string | null;
  folder_name: string | null;
  folder_url: string | null;
  connected: boolean;
  stats: PortalStats;
}

export interface AdminAlbum {
  id: string;
  event_id: string | null;
  slug: string;
  title: string;
  monogram: string;
  event_date: string | null;
  expires_at: string;
  uploads_open: boolean;
  provider: PhotoProvider | null;
  provider_account: string | null;
  folder_url: string | null;
  connected_at: string | null;
  created_at: string;
  photos?: number;
}

const TOKEN_KEY = 'ft_portal_token';

export const PROVIDER_NAMES: Record<PhotoProvider, string> = {
  google: 'Google Drive',
  onedrive: 'OneDrive',
};

export function initials(title: string): string {
  const parts = title
    .split(/\s*(?:&|\by\b|\band\b|\+)\s*/i)
    .map(s => s.trim())
    .filter(Boolean);
  const letters = (parts.length > 1 ? parts : title.split(/\s+/))
    .map(p => p.charAt(0).toUpperCase())
    .filter(Boolean);
  return letters.slice(0, 3).join('');
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-GT', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function weddingDate(d: string | null | undefined): string {
  const m = (d ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} · ${m[2]} · ${m[1]}` : '';
}

export function photoError(e: unknown): string {
  const m = String((e as any)?.message ?? e ?? '');
  if (m.includes('too_many_attempts')) return 'Demasiados intentos. Esperá 15 minutos y probá de nuevo.';
  if (m.includes('album_closed')) return 'Este álbum ya no está recibiendo fotos.';
  if (m.includes('album_not_ready')) return 'Los novios todavía están conectando su Google Drive. Probá de nuevo en un rato.';
  if (/start_failed|chunk_failed|invalid_upload/.test(m)) return 'No pudimos enviar la foto a Google Drive. Intentá de nuevo.';
  if (m.includes('invalid_count')) return 'Podés subir hasta 15 fotos por carga.';
  if (m.includes('too_many_batches')) return 'Subiste muchas tandas seguidas. Esperá un rato y probá de nuevo.';
  if (m.includes('invalid_session')) return 'Tu sesión venció. Ingresá tu código de nuevo.';
  if (m.includes('not_configured')) return 'La conexión con Google Drive todavía no está habilitada. Te avisamos en cuanto esté lista.';
  if (/invalid_file|exceeded|too large|413/i.test(m)) return 'Una de las fotos es demasiado grande (máximo 50 MB).';
  if (/mime|content type|415/i.test(m)) return 'Una de las fotos tiene un formato que no se acepta. Usá JPG, PNG o HEIC.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'No hay conexión con el servidor. Revisá tu internet e intentá de nuevo.';
  if (m.includes('duplicate key') && m.includes('slug')) return 'Ese link ya está en uso. Cambiá el slug.';
  return 'Algo salió mal. Intentá de nuevo en un momento.';
}

export async function compressImage(file: File, maxSide = 4096, quality = 0.9): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 12_000_000) {
      bmp.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bmp.close();
      return file;
    }
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

function contentTypeFor(blob: Blob, fallbackName = ''): string {
  if (blob.type) return blob.type;
  if (/\.heic$/i.test(fallbackName)) return 'image/heic';
  if (/\.heif$/i.test(fallbackName)) return 'image/heif';
  return 'image/jpeg';
}

@Injectable({ providedIn: 'root' })
export class PhotosService {
  private sb = inject(SupabaseService);
  readonly functionsUrl = `${environment.supabaseUrl}/functions/v1`;

  get token(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  setToken(t: string | null): void {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { }
  }

  guestUrl(slug: string): string {
    return `${location.origin}/f/${slug}`;
  }

  portalUrl(): string {
    return `${location.origin}/fotos`;
  }

  async album(slug: string): Promise<PhotoAlbumPublic | null> {
    const { data, error } = await this.sb.api.rpc('photo_album_public', { p_slug: slug });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return (row as PhotoAlbumPublic) ?? null;
  }

  async startBatch(slug: string, count: number, guest: string): Promise<{ batch_id: string; album_id: string }> {
    const { data, error } = await this.sb.api.rpc('photo_start_batch', { p_slug: slug, p_count: count, p_guest: guest || null });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error('album_closed');
    return row as { batch_id: string; album_id: string };
  }

  async uploadToDrive(batchId: string, blob: Blob, originalName = ''): Promise<void> {
    const start = await this.callFunction<{ upload_id: string; chunk_size: number }>('photos-upload', {
      batch_id: batchId,
      name: originalName,
      size: blob.size,
      type: contentTypeFor(blob, originalName),
    });
    let offset = 0;
    let tries = 0;
    while (offset < blob.size) {
      const part = blob.slice(offset, Math.min(offset + start.chunk_size, blob.size));
      try {
        const res = await fetch(`${this.functionsUrl}/photos-upload?upload_id=${start.upload_id}&offset=${offset}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream', apikey: environment.supabaseAnonKey },
          body: part,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data as any)?.error || `http_${res.status}`);
        if ((data as any).done) return;
        const next = Number((data as any).next);
        if (!(next > offset)) throw new Error('chunk_failed');
        offset = next;
        tries = 0;
      } catch (e) {
        if (++tries >= 3) throw e;
        await new Promise(r => setTimeout(r, 1200 * tries));
      }
    }
  }

  async login(code: string): Promise<boolean> {
    const { data, error } = await this.sb.api.rpc('photo_portal_login', { p_code: code });
    if (error) throw error;
    if (!data) return false;
    this.setToken(String(data));
    return true;
  }

  async portal(): Promise<PortalAlbum> {
    const { data, error } = await this.sb.api.rpc('photo_portal_get', { p_token: this.token });
    if (error) throw error;
    if (!data) throw new Error('invalid_session');
    return data as PortalAlbum;
  }

  async setOpen(open: boolean): Promise<void> {
    const { error } = await this.sb.api.rpc('photo_portal_set_open', { p_token: this.token, p_open: open });
    if (error) throw error;
  }

  async disconnect(): Promise<void> {
    const { error } = await this.sb.api.rpc('photo_portal_disconnect', { p_token: this.token });
    if (error) throw error;
  }

  async logout(): Promise<void> {
    const t = this.token;
    this.setToken(null);
    if (t) await this.sb.api.rpc('photo_portal_logout', { p_token: t });
  }

  private async callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${this.functionsUrl}/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: environment.supabaseAnonKey },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any)?.error || `http_${res.status}`);
    return data as T;
  }

  async connectUrl(provider: PhotoProvider): Promise<string> {
    const data = await this.callFunction<{ url: string }>('photos-oauth', { token: this.token, provider });
    return data.url;
  }

  async listAlbums(): Promise<AdminAlbum[]> {
    const { data, error } = await this.sb.api
      .from('photo_albums')
      .select('id, event_id, slug, title, monogram, event_date, expires_at, uploads_open, provider, provider_account, folder_url, connected_at, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    const albums = (data ?? []) as AdminAlbum[];
    await Promise.all(albums.map(async a => {
      const { count } = await this.sb.api
        .from('photo_uploads')
        .select('id', { count: 'exact', head: true })
        .eq('album_id', a.id)
        .eq('status', 'done');
      a.photos = count ?? 0;
    }));
    return albums;
  }

  async createAlbum(title: string, monogram: string, slug: string, eventId: string | null, eventDate: string | null): Promise<{ album_id: string; access_code: string; valid_until: string }> {
    const { data, error } = await this.sb.api.rpc('photo_album_create', {
      p_title: title,
      p_monogram: monogram,
      p_slug: slug,
      p_event_id: eventId,
      p_event_date: eventDate || null,
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    return row as { album_id: string; access_code: string; valid_until: string };
  }

  async regenerateCode(albumId: string): Promise<string> {
    const { data, error } = await this.sb.api.rpc('photo_album_regenerate_code', { p_album: albumId });
    if (error) throw error;
    return String(data);
  }

  async deleteAlbum(albumId: string): Promise<void> {
    const { error } = await this.sb.api.from('photo_albums').delete().eq('id', albumId);
    if (error) throw error;
  }
}
