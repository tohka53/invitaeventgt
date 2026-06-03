import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n.service';
import { PRESETS } from '../../core/presets';
import { EventCategory, ThemePreset } from '../../core/models';
import { environment } from '../../../environments/environment';

type Filter = 'all' | EventCategory;

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './templates.component.html',
  styleUrls: ['./templates.component.scss'],
})
export class TemplatesComponent {
  i18n = inject(I18nService);
  brand = environment.brand;
  filter = signal<Filter>('all');

  filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'templates.all' },
    { key: 'boda', label: 'templates.weddings' },
    { key: 'cumpleanos', label: 'templates.birthdays' },
    { key: 'otros', label: 'templates.others' },
  ];

  list = computed<ThemePreset[]>(() => {
    const f = this.filter();
    return f === 'all' ? PRESETS : PRESETS.filter(p => p.category === f);
  });

  displayFont(p: ThemePreset): string {
    return `'${p.fonts.display}', cursive`;
  }

  layoutName(p: ThemePreset): string {
    const m: Record<string, string> = {
      classic: 'Clásico', split: 'Dos columnas', minimal: 'Minimalista', festive: 'Festivo',
      editorial: 'Editorial', botanical: 'Botánico', monogram: 'Medallón', modern: 'Moderno',
    };
    return m[p.layout] || p.layout;
  }

  catLabel(c: EventCategory): string {
    return c === 'boda' ? this.i18n.t('templates.weddings')
      : c === 'cumpleanos' ? this.i18n.t('templates.birthdays')
      : this.i18n.t('templates.others');
  }
}
