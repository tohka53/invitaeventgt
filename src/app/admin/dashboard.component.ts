import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SupabaseService } from '../core/supabase.service';
import { EventData } from '../core/models';
import { getPreset } from '../core/presets';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <header class="top">
    <div>
      <h1>Tus eventos</h1>
      <p>Gestiona invitaciones, invitados y confirmaciones.</p>
    </div>
    <a class="new" routerLink="/admin/evento/new">+ Nuevo evento</a>
  </header>

  <div class="warn" *ngIf="!sb.configured">
    ⚠ Supabase no está configurado. Conecta tu proyecto en <code>src/environments/environment.ts</code> y ejecuta <code>supabase/schema.sql</code>.
  </div>

  <div class="stats" *ngIf="sb.configured">
    <div class="stat"><span class="stat__n">{{ events().length }}</span><span class="stat__l">Eventos</span></div>
    <div class="stat"><span class="stat__n">{{ activeCount() }}</span><span class="stat__l">Activos</span></div>
    <div class="stat"><span class="stat__n">{{ draftCount() }}</span><span class="stat__l">Borradores</span></div>
  </div>

  <p class="loading" *ngIf="loading">Cargando…</p>
  <p class="empty" *ngIf="!loading && sb.configured && !events().length">Aún no tienes eventos. Crea el primero.</p>

  <div class="grid">
    <div class="ev" *ngFor="let e of events()">
      <div class="ev__head" [style.background]="presetColor(e)">
        <span class="ev__badge" [class.draft]="e.status!=='active'">{{ e.status === 'active' ? 'Activo' : (e.status === 'archived' ? 'Archivado' : 'Borrador') }}</span>
      </div>
      <div class="ev__body">
        <h3>{{ e.title }}</h3>
        <p class="ev__meta">{{ catName(e.category) }} · {{ e.eventDate | date:'mediumDate' }}</p>
        <p class="ev__preset">Plantilla: {{ presetName(e) }}</p>
        <div class="ev__actions">
          <a [routerLink]="['/admin/evento', e.id]">Editar</a>
          <a [href]="'/i/' + e.slug" target="_blank">Ver</a>
          <button (click)="copyLink(e)">{{ copied === e.id ? '¡Copiado!' : 'Copiar link' }}</button>
        </div>
      </div>
    </div>
  </div>
  `,
  styles: [`
    .top { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.4rem; }
    h1 { font-family: 'Cormorant Garamond', serif; font-size: 1.9rem; color: #2b2521; }
    .top p { color: #8a7e72; font-size: .9rem; }
    .new { background: #c1a06a; color: #fff; text-decoration: none; padding: .7rem 1.3rem; border-radius: 30px; font-size: .9rem; }
    .new:hover { filter: brightness(.93); }
    .warn { background: #fdf3e3; border: 1px solid #e9d4a8; color: #8a6d2f; font-size: .85rem; padding: .9rem; border-radius: 12px; margin-bottom: 1.4rem; }
    code { background: rgba(0,0,0,.06); padding: 0 .3rem; border-radius: 4px; }
    .stats { display: flex; gap: 1rem; margin-bottom: 1.6rem; }
    .stat { background: #fff; border: 1px solid #e3d6bf; border-radius: 14px; padding: 1rem 1.4rem; text-align: center; min-width: 100px; }
    .stat__n { display: block; font-family: 'Cormorant Garamond', serif; font-size: 1.8rem; color: #c1a06a; }
    .stat__l { font-size: .75rem; color: #8a7e72; text-transform: uppercase; letter-spacing: .08em; }
    .loading, .empty { color: #8a7e72; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px,1fr)); gap: 1.2rem; }
    .ev { background: #fff; border: 1px solid #e3d6bf; border-radius: 16px; overflow: hidden; }
    .ev__head { height: 70px; position: relative; }
    .ev__badge { position: absolute; top: .6rem; right: .6rem; background: #fff; color: #2b7a3e; font-size: .68rem; padding: .25rem .6rem;
      border-radius: 20px; letter-spacing: .05em; text-transform: uppercase; }
    .ev__badge.draft { color: #8a7e72; }
    .ev__body { padding: 1rem 1.1rem 1.2rem; }
    .ev__body h3 { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #2b2521; }
    .ev__meta { color: #8a7e72; font-size: .82rem; margin: .2rem 0; }
    .ev__preset { color: #8a7e72; font-size: .78rem; margin-bottom: .8rem; }
    .ev__actions { display: flex; gap: .8rem; align-items: center; flex-wrap: wrap; }
    .ev__actions a, .ev__actions button { font-size: .8rem; color: #c1a06a; text-decoration: none; background: none; border: 0; cursor: pointer; padding: 0; }
    .ev__actions a:hover, .ev__actions button:hover { text-decoration: underline; }
  `],
})
export class DashboardComponent implements OnInit {
  sb = inject(SupabaseService);
  events = signal<EventData[]>([]);
  loading = false;
  copied: string | null = null;

  activeCount = computed(() => this.events().filter(e => e.status === 'active').length);
  draftCount = computed(() => this.events().filter(e => e.status !== 'active').length);

  async ngOnInit() {
    if (!this.sb.configured) return;
    this.loading = true;
    try { this.events.set(await this.sb.listEvents()); }
    catch { /* noop */ }
    finally { this.loading = false; }
  }

  catName(c: string) { return c === 'boda' ? 'Boda' : c === 'cumpleanos' ? 'Cumpleaños' : 'Evento'; }
  presetName(e: EventData) { return getPreset(e.presetId)?.name || e.presetId; }
  presetColor(e: EventData) { return getPreset(e.presetId)?.colors.primary || '#c1a06a'; }

  copyLink(e: EventData) {
    const url = `${location.origin}/i/${e.slug}`;
    navigator.clipboard?.writeText(url);
    this.copied = e.id!;
    setTimeout(() => (this.copied = null), 1500);
  }
}
