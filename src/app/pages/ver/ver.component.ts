import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SupabaseService } from '../../core/supabase.service';
import { ShareAccessService } from '../../core/share-access.service';
import { I18nService } from '../../core/i18n.service';
import { getPreset } from '../../core/presets';
import { ThemePreset } from '../../core/models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-ver',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './ver.component.html',
  styleUrls: ['./ver.component.scss'],
})
export class VerComponent implements OnInit {
  private sb = inject(SupabaseService);
  private share = inject(ShareAccessService);
  private route = inject(ActivatedRoute);
  i18n = inject(I18nService);
  brand = environment.brand;

  code = '';
  loading = false;
  error = '';
  presets = signal<ThemePreset[]>([]);
  unlocked = signal(false);
  label = '';
  expiresAt = '';

  ngOnInit() {
    // ¿ya hay acceso válido en esta sesión?
    const cur = this.share.current();
    if (cur) { this.applyIds(cur.ids); this.label = cur.label || ''; this.unlocked.set(true); }
    // código por query (?codigo=XXXX)
    const q = this.route.snapshot.queryParamMap.get('codigo');
    if (q && !this.unlocked()) { this.code = q.toUpperCase(); this.validate(); }
  }

  private applyIds(ids: string[]) {
    this.presets.set(ids.map(id => getPreset(id)).filter((p): p is ThemePreset => !!p));
  }

  layoutName(p: ThemePreset): string {
    const m: Record<string, string> = {
      classic: 'Clásico', split: 'Dos columnas', minimal: 'Minimalista', festive: 'Festivo',
      editorial: 'Editorial', botanical: 'Botánico', monogram: 'Medallón', modern: 'Moderno',
    };
    return m[p.layout] || p.layout;
  }
  displayFont(p: ThemePreset) { return `'${p.fonts.display}', cursive`; }

  async validate() {
    const c = this.code.trim().toUpperCase();
    if (!c) return;
    this.loading = true; this.error = '';
    try {
      if (!this.sb.configured) { this.error = 'El servicio no está configurado.'; return; }
      const res = await this.sb.resolveShare(c);
      if (!res) { this.error = 'Código inválido o expirado.'; return; }
      this.share.save(res.preset_ids, res.expires_at, c, res.label);
      this.applyIds(res.preset_ids);
      this.label = res.label || '';
      this.expiresAt = res.expires_at;
      this.unlocked.set(true);
    } catch (e: any) {
      this.error = e?.message || 'No se pudo validar el código.';
    } finally {
      this.loading = false;
    }
  }

  reset() {
    this.share.clear();
    this.unlocked.set(false);
    this.presets.set([]);
    this.code = '';
  }
}
