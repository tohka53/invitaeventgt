import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../core/supabase.service';
import { PRESETS } from '../core/presets';
import { EventCategory, TemplateShare, ThemePreset } from '../core/models';

@Component({
  selector: 'app-shares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './shares.component.html',
  styleUrls: ['./shares.component.scss'],
})
export class SharesComponent implements OnInit {
  sb = inject(SupabaseService);
  origin = typeof location !== 'undefined' ? location.origin : '';

  presets = PRESETS;
  selected = new Set<string>();
  label = '';
  hours = 48;
  creating = false;
  error = '';
  lastCode = '';
  copied: string | null = null;

  shares = signal<TemplateShare[]>([]);

  cats: { key: EventCategory; name: string }[] = [
    { key: 'boda', name: 'Bodas' },
    { key: 'cumpleanos', name: 'Cumpleaños' },
    { key: 'otros', name: 'Otros eventos' },
  ];

  byCat(c: EventCategory): ThemePreset[] { return this.presets.filter(p => p.category === c); }
  selectedCount = computed(() => this.selected.size);

  async ngOnInit() {
    if (this.sb.configured) await this.load();
  }
  async load() {
    try { this.shares.set(await this.sb.listShares()); } catch { /* */ }
  }

  toggle(id: string) { this.selected.has(id) ? this.selected.delete(id) : this.selected.add(id); }
  isSel(id: string) { return this.selected.has(id); }
  selectCat(c: EventCategory) { this.byCat(c).forEach(p => this.selected.add(p.id)); }
  clearSel() { this.selected.clear(); }

  private genCode(len = 6): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const arr = new Uint32Array(len);
    (crypto as any).getRandomValues(arr);
    return Array.from(arr, n => chars[n % chars.length]).join('');
  }

  async create() {
    if (!this.selected.size) { this.error = 'Selecciona al menos una plantilla.'; return; }
    this.creating = true; this.error = ''; this.lastCode = '';
    try {
      const code = this.genCode();
      const expires = new Date(Date.now() + this.hours * 3600000).toISOString();
      const share: TemplateShare = { code, label: this.label, preset_ids: [...this.selected], expires_at: expires };
      await this.sb.createShare(share);
      this.lastCode = code;
      this.label = ''; this.selected.clear();
      await this.load();
    } catch (e: any) {
      this.error = e?.message || 'No se pudo crear el código.';
    } finally {
      this.creating = false;
    }
  }

  shareLink(s: TemplateShare) { return `${this.origin}/ver?codigo=${s.code}`; }
  copyLink(s: TemplateShare) {
    navigator.clipboard?.writeText(this.shareLink(s));
    this.copied = s.id!;
    setTimeout(() => (this.copied = null), 1500);
  }
  expired(s: TemplateShare) { return new Date(s.expires_at).getTime() < Date.now(); }
  remaining(s: TemplateShare): string {
    const ms = new Date(s.expires_at).getTime() - Date.now();
    if (ms <= 0) return 'Expirado';
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return h >= 1 ? `${h}h ${m}m` : `${m}m`;
  }
  async del(s: TemplateShare) {
    if (s.id && confirm('¿Eliminar este código?')) { await this.sb.deleteShare(s.id); await this.load(); }
  }
}
