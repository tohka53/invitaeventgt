import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../core/supabase.service';
import { AdminAlbum, PhotosService, formatDate, initials, photoError, slugify, weddingDate } from '../core/photos.service';
import { EventData } from '../core/models';

interface IssuedCode {
  albumId: string;
  title: string;
  slug: string;
  code: string;
  validUntil: string;
}

@Component({
  selector: 'app-albums',
  standalone: true,
  imports: [FormsModule],
  template: `
  <header class="top">
    <h1>Álbumes de fotos</h1>
    <p>Crea un álbum para una boda: se genera un código de 6 dígitos que vale un mes exacto. Con ese código los novios entran a <code>/fotos</code>, conectan su Google Drive u OneDrive y descargan su QR. Los invitados suben fotos en <code>/f/slug</code> y van directo a esa carpeta.</p>
  </header>

  @if (!sb.configured) {
    <div class="warn">⚠ Supabase no está configurado.</div>
  }

  <section class="creator">
    <div class="form">
      <label>Nombres de los novios
        <input [(ngModel)]="title" (ngModelChange)="onTitle()" placeholder="Vivi & Wilson" maxlength="80">
      </label>
      <label class="sm">Monograma
        <input [(ngModel)]="monogram" (ngModelChange)="monoTouched = true" placeholder="VW" maxlength="3">
      </label>
      <label>Link de invitados
        <span class="slug"><em>/f/</em><input [(ngModel)]="slug" (ngModelChange)="slugTouched = true" placeholder="vivi-wilson" maxlength="60"></span>
      </label>
      <label class="md">Fecha de la boda
        <input type="date" [(ngModel)]="eventDate">
      </label>
      <label>Invitación (opcional)
        <select [(ngModel)]="eventId" (ngModelChange)="onEvent()">
          <option [ngValue]="null">— Sin vincular —</option>
          @for (e of events(); track e.id) {
            <option [ngValue]="e.id">{{ e.title }}</option>
          }
        </select>
      </label>
      <button class="primary" (click)="create()" [disabled]="busy() || !title.trim() || !slug.trim()">
        {{ busy() ? 'Creando…' : 'Crear álbum y generar código' }}
      </button>
    </div>
    @if (error()) {
      <p class="err">{{ error() }}</p>
    }
    @if (issued(); as i) {
      <div class="issued">
        <div>
          <span class="issued__l">Código para {{ i.title }}</span>
          <strong class="issued__code">{{ i.code }}</strong>
          <span class="issued__l">Vence el {{ date(i.validUntil) }} · se muestra solo esta vez</span>
        </div>
        <div class="issued__actions">
          <button class="primary" (click)="copyMessage(i)">{{ copied() === 'msg' ? '¡Copiado!' : 'Copiar mensaje' }}</button>
          <a class="ghost" [href]="waLink(i)" target="_blank" rel="noopener">Enviar por WhatsApp</a>
        </div>
      </div>
    }
  </section>

  <section class="list">
    <h2>Álbumes</h2>
    @if (loading()) {
      <p class="muted">Cargando…</p>
    } @else if (!albums().length) {
      <p class="muted">Aún no hay álbumes.</p>
    } @else {
      <div class="cards">
        @for (a of albums(); track a.id) {
          <article class="card" [class.dim]="expired(a)">
            <div class="card__head">
              <span class="mono">{{ a.monogram || initials(a.title) }}</span>
              <div>
                <h3>{{ a.title }}</h3>
                <a [href]="'/f/' + a.slug" target="_blank" rel="noopener">/f/{{ a.slug }}</a>
              </div>
            </div>
            <ul class="meta">
              <li><span>Boda</span>{{ wdate(a.event_date) || '—' }}</li>
              <li><span>Vence</span>{{ expired(a) ? 'Vencido' : date(a.expires_at) }}</li>
              <li><span>Nube</span>{{ a.connected_at ? (a.provider === 'onedrive' ? 'OneDrive' : 'Google Drive') + ' · ' + (a.provider_account || 'conectado') : 'Sin conectar' }}</li>
              <li><span>Fotos</span>{{ a.photos ?? 0 }}</li>
              <li><span>Recepción</span>{{ a.uploads_open ? 'Abierta' : 'Pausada' }}</li>
            </ul>
            <div class="actions">
              <button class="link" (click)="copyGuest(a)">{{ copied() === a.id ? '¡Copiado!' : 'Copiar link invitados' }}</button>
              @if (!expired(a)) {
                <button class="link" (click)="regenerate(a)">Nuevo código</button>
              }
              @if (a.folder_url) {
                <a class="link" [href]="a.folder_url" target="_blank" rel="noopener">Carpeta ↗</a>
              }
              <button class="link danger" (click)="remove(a)">Eliminar</button>
            </div>
          </article>
        }
      </div>
    }
  </section>
  `,
  styles: [`
    :host { display: block; font-family: 'Montserrat', sans-serif; color: #2b2521; }
    .top { margin-bottom: 1.2rem; }
    .top h1 { font-family: 'Cormorant Garamond', serif; font-size: 1.9rem; }
    .top p { color: #8a7e72; font-size: .9rem; max-width: 52rem; }
    code { background: rgba(0,0,0,.06); padding: 0 .3rem; border-radius: 4px; }
    .warn { background: #fdf3e3; border: 1px solid #e9d4a8; color: #8a6d2f; font-size: .85rem; padding: .9rem; border-radius: 12px; margin-bottom: 1.2rem; }
    .creator { background: #fff; border: 1px solid #e3d6bf; border-radius: 16px; padding: 1.4rem; margin-bottom: 1.8rem; }
    .form { display: flex; flex-wrap: wrap; gap: .9rem; align-items: flex-end; }
    .form label { display: flex; flex-direction: column; gap: .35rem; font-size: .78rem; color: #8a7e72; flex: 1 1 200px; }
    .form label.sm { flex: 0 1 110px; }
    .form label.md { flex: 0 1 170px; }
    .form input, .form select { padding: .65rem .8rem; border: 1px solid #e3d6bf; border-radius: 8px; font-size: .92rem; color: #2b2521; background: #fff; width: 100%; }
    .form input:focus, .form select:focus { outline: none; border-color: #c1a06a; }
    .slug { display: flex; align-items: center; border: 1px solid #e3d6bf; border-radius: 8px; background: #fff; }
    .slug em { font-style: normal; color: #8a7e72; padding-left: .7rem; font-size: .92rem; }
    .slug input { border: 0; padding-left: .2rem; }
    .primary { background: #c1a06a; color: #fff; border: 0; border-radius: 30px; padding: .7rem 1.3rem; cursor: pointer; font-size: .88rem; white-space: nowrap; }
    .primary:disabled { opacity: .6; cursor: not-allowed; }
    .ghost { border: 1px solid #c1a06a; color: #8a6d2f; border-radius: 30px; padding: .62rem 1.2rem; font-size: .88rem; text-decoration: none; white-space: nowrap; }
    .err { color: #b14b4b; font-size: .85rem; margin-top: .8rem; }
    .issued { margin-top: 1.2rem; background: #EEF1E6; border: 1px solid #C9D1B3; border-radius: 14px; padding: 1.1rem 1.3rem; display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; justify-content: space-between; }
    .issued__l { display: block; font-size: .78rem; color: #4B5A2A; }
    .issued__code { display: block; font-family: 'Cormorant Garamond', serif; font-size: 2.6rem; letter-spacing: .28em; color: #2F3820; line-height: 1.1; margin: .2rem 0; }
    .issued__actions { display: flex; gap: .6rem; flex-wrap: wrap; }
    .list h2 { font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; margin-bottom: .8rem; }
    .muted { color: #8a7e72; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.1rem; }
    .card { background: #fff; border: 1px solid #e3d6bf; border-radius: 16px; padding: 1.1rem 1.2rem; display: flex; flex-direction: column; gap: .9rem; }
    .card.dim { opacity: .6; }
    .card__head { display: flex; gap: .8rem; align-items: center; }
    .card__head h3 { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; line-height: 1.2; }
    .card__head a { font-size: .8rem; color: #4B5A2A; }
    .mono { width: 46px; height: 46px; border-radius: 50%; background: #4B5A2A; color: #fff; display: flex; align-items: center; justify-content: center;
      font-family: 'Great Vibes', cursive; font-size: 19px; letter-spacing: -.12em; padding-right: .12em; flex: none; }
    .meta { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: .5rem .9rem; font-size: .84rem; }
    .meta span { display: block; font-size: .7rem; text-transform: uppercase; letter-spacing: .06em; color: #8a7e72; }
    .actions { display: flex; flex-wrap: wrap; gap: .9rem; }
    .link { background: none; border: 0; color: #a0834a; cursor: pointer; font-size: .82rem; padding: 0; text-decoration: none; }
    .link:hover { text-decoration: underline; }
    .link.danger { color: #a14b4b; }
  `],
})
export class AlbumsComponent implements OnInit {
  sb = inject(SupabaseService);
  private photos = inject(PhotosService);

  title = '';
  monogram = '';
  slug = '';
  eventId: string | null = null;
  eventDate = '';
  monoTouched = false;
  slugTouched = false;

  events = signal<EventData[]>([]);
  albums = signal<AdminAlbum[]>([]);
  loading = signal(false);
  busy = signal(false);
  error = signal('');
  issued = signal<IssuedCode | null>(null);
  copied = signal<string | null>(null);

  initials = initials;
  date = formatDate;
  wdate = weddingDate;

  async ngOnInit() {
    if (!this.sb.configured) return;
    try { this.events.set(await this.sb.listEvents()); } catch { }
    await this.load();
  }

  async load() {
    this.loading.set(true);
    try {
      this.albums.set(await this.photos.listAlbums());
    } catch (e) {
      this.error.set(photoError(e));
    } finally {
      this.loading.set(false);
    }
  }

  onTitle() {
    if (!this.monoTouched) this.monogram = initials(this.title);
    if (!this.slugTouched) this.slug = slugify(this.title);
  }

  onEvent() {
    const ev = this.events().find(e => e.id === this.eventId);
    if (ev?.eventDate && !this.eventDate) this.eventDate = ev.eventDate.slice(0, 10);
  }

  expired(a: AdminAlbum): boolean {
    return new Date(a.expires_at).getTime() < Date.now();
  }

  async create() {
    const slug = slugify(this.slug);
    if (slug.length < 3) {
      this.error.set('El link debe tener al menos 3 letras o números.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const res = await this.photos.createAlbum(this.title.trim(), this.monogram.trim() || initials(this.title), slug, this.eventId, this.eventDate || null);
      this.issued.set({ albumId: res.album_id, title: this.title.trim(), slug, code: res.access_code, validUntil: res.valid_until });
      this.title = '';
      this.monogram = '';
      this.slug = '';
      this.eventId = null;
      this.eventDate = '';
      this.monoTouched = false;
      this.slugTouched = false;
      await this.load();
    } catch (e) {
      this.error.set(photoError(e));
    } finally {
      this.busy.set(false);
    }
  }

  async regenerate(a: AdminAlbum) {
    if (!confirm(`¿Generar un código nuevo para ${a.title}? El código anterior deja de funcionar. La fecha de vencimiento no cambia.`)) return;
    try {
      const code = await this.photos.regenerateCode(a.id);
      this.issued.set({ albumId: a.id, title: a.title, slug: a.slug, code, validUntil: a.expires_at });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      this.error.set(photoError(e));
    }
  }

  async remove(a: AdminAlbum) {
    if (!confirm(`¿Eliminar el álbum de ${a.title}? Las fotos que ya están en su Drive no se tocan.`)) return;
    try {
      await this.photos.deleteAlbum(a.id);
      if (this.issued()?.albumId === a.id) this.issued.set(null);
      await this.load();
    } catch (e) {
      this.error.set(photoError(e));
    }
  }

  private message(i: IssuedCode): string {
    return `¡Hola, ${i.title}! Este es tu portal de fotos de la boda.\n\n` +
      `1. Entrá a ${this.photos.portalUrl()}\n` +
      `2. Ingresá tu código: ${i.code}\n` +
      `3. Conectá tu Google Drive u OneDrive y descargá tu QR para las mesas.\n\n` +
      `El código vence el ${formatDate(i.validUntil)}.\n` +
      `Link para tus invitados: ${this.photos.guestUrl(i.slug)}`;
  }

  copyMessage(i: IssuedCode) {
    navigator.clipboard?.writeText(this.message(i));
    this.flash('msg');
  }

  waLink(i: IssuedCode): string {
    return `https://wa.me/?text=${encodeURIComponent(this.message(i))}`;
  }

  copyGuest(a: AdminAlbum) {
    navigator.clipboard?.writeText(this.photos.guestUrl(a.slug));
    this.flash(a.id);
  }

  private flash(key: string) {
    this.copied.set(key);
    setTimeout(() => this.copied.set(null), 1600);
  }
}
