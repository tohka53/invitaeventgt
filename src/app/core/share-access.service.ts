import { Injectable } from '@angular/core';

interface StoredShare { ids: string[]; exp: number; code: string; label?: string; }
const KEY = 'tpl_share_access';

/** Maneja el acceso del invitado a las plantillas mediante un código válido (en sessionStorage). */
@Injectable({ providedIn: 'root' })
export class ShareAccessService {
  private read(): StoredShare | null {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as StoredShare;
      if (!s.exp || Date.now() > s.exp) { this.clear(); return null; }
      return s;
    } catch { return null; }
  }

  save(ids: string[], expiresAtIso: string, code: string, label?: string) {
    const data: StoredShare = { ids, exp: new Date(expiresAtIso).getTime(), code, label };
    sessionStorage.setItem(KEY, JSON.stringify(data));
  }

  clear() { sessionStorage.removeItem(KEY); }

  current(): StoredShare | null { return this.read(); }

  allowedIds(): string[] | null {
    return this.read()?.ids ?? null;
  }

  isAllowed(presetId: string): boolean {
    const s = this.read();
    return !!s && s.ids.includes(presetId);
  }
}
