import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { PhotosService, PortalAlbum, initials, photoError, weddingDate } from '../../core/photos.service';
import { pathData, qrModules } from '../../core/qr';

const CAMERA = 'M160 225H40Q14 225 14 199V76Q14 50 40 50H112L121 33Q125 26 133 26H187Q195 26 199 33L208 50H280Q306 50 306 76V199Q306 225 280 225H160A80 80 0 1 1 160 65A80 80 0 1 1 160 225';
const SPRIG = '<path d="M6 84C50 82 100 44 152 10"/><path d="M19.4 82.4Q29.8 97.0 47.7 98.1Q37.3 83.4 19.4 82.4Z" fill="#DDE3CC"/><path d="M19.4 82.4L42.1 94.9" stroke-width="0.6"/><path d="M30.3 79.7Q45.1 70.8 47.5 53.7Q32.7 62.6 30.3 79.7Z"/><path d="M30.3 79.7L44.0 58.9" stroke-width="0.6"/><path d="M42.9 75.3Q54.7 86.8 71.0 84.7Q59.2 73.2 42.9 75.3Z"/><path d="M42.9 75.3L65.4 82.8" stroke-width="0.6"/><path d="M54.2 70.4Q66.4 60.4 66.2 44.6Q54.0 54.6 54.2 70.4Z" fill="#DDE3CC"/><path d="M54.2 70.4L63.8 49.8" stroke-width="0.6"/><path d="M67.2 63.9Q79.1 73.0 93.6 69.4Q81.7 60.3 67.2 63.9Z"/><path d="M67.2 63.9L88.3 68.3" stroke-width="0.6"/><path d="M78.9 57.3Q89.1 47.3 87.6 33.1Q77.5 43.1 78.9 57.3Z"/><path d="M78.9 57.3L85.9 38.0" stroke-width="0.6"/><path d="M92.3 49.2Q103.5 56.7 116.3 52.6Q105.1 45.2 92.3 49.2Z" fill="#DDE3CC"/><path d="M92.3 49.2L111.5 52.0" stroke-width="0.6"/><path d="M104.3 41.6Q113.0 32.2 111.1 19.6Q102.4 29.0 104.3 41.6Z"/><path d="M104.3 41.6L109.7 24.0" stroke-width="0.6"/><path d="M118.0 32.6Q128.1 38.9 139.4 35.0Q129.3 28.7 118.0 32.6Z"/><path d="M118.0 32.6L135.1 34.5" stroke-width="0.6"/><path d="M130.3 24.4Q137.8 16.0 135.9 5.0Q128.5 13.3 130.3 24.4Z" fill="#DDE3CC"/><path d="M130.3 24.4L134.8 8.9" stroke-width="0.6"/><path d="M141.1 17.2Q150.1 22.8 160.1 19.3Q151.1 13.7 141.1 17.2Z"/><path d="M141.1 17.2L156.3 18.9" stroke-width="0.6"/><path d="M152.0 10.0Q162.8 8.2 168.7 -0.9Q158.0 0.8 152.0 10.0Z" fill="#DDE3CC"/><path d="M152.0 10.0L165.4 1.2" stroke-width="0.6"/><path d="M48.5 73.0L51.3 84.6" stroke-width="0.8"/><ellipse cx="51.3" cy="84.6" rx="5" ry="3.7" transform="rotate(77 51.3 84.6)" fill="#4B5A2A" stroke="none"/><path d="M73.1 60.7L77.3 72.9" stroke-width="0.8"/><ellipse cx="77.3" cy="72.9" rx="5" ry="3.7" transform="rotate(71 77.3 72.9)" fill="#4B5A2A" stroke="none"/><path d="M86.3 52.9L79.1 44.6" stroke-width="0.8"/><ellipse cx="79.1" cy="44.6" rx="5" ry="3.7" transform="rotate(-131 79.1 44.6)" fill="#4B5A2A" stroke="none"/>';

@Component({
  selector: 'app-fotos-tarjeta',
  standalone: true,
  template: `
  <div class="ft">
    <div class="ft-print-bar">
      <span>Hoja carta horizontal con 2 tarjetas de 5 × 7 in. Imprimí al 100 % (sin ajustar a la página) y cortá por la línea punteada. Para PDF elegí "Guardar como PDF".</span>
      <button type="button" class="ft-btn ft-btn--sm" style="background:#fff;color:#2F3820" (click)="print()">Imprimir / guardar PDF</button>
    </div>
    @if (album(); as a) {
      <div class="ft-print-stage">
        <div class="ft-sheet">
          <div class="ft-sheet__cards">
            @for (n of cards; track n) {
              <section class="ft-tcard" aria-label="Tarjeta de mesa">
                <div class="ft-tcard__frame"></div>
                <div class="ft-tcard__in">
                  <div class="ft-tcard__title">
                    <p class="ft-tcard__cap">Capturá</p>
                    <p class="ft-tcard__script">el momento</p>
                  </div>
                  <div class="ft-tcard__cam">
                    <span class="ft-tcard__camera" [innerHTML]="camera()"></span>
                    <span class="ft-tcard__sprig--r" [innerHTML]="sprig"></span>
                    <span class="ft-tcard__sprig--l" [innerHTML]="sprig"></span>
                  </div>
                  <div class="ft-tcard__text">
                    <p class="ft-tcard__caps">Compartí tus fotos con nosotros</p>
                    <p class="ft-tcard__body">Queremos ver nuestra boda a través de tus ojos.</p>
                  </div>
                  <div class="ft-tcard__sign">
                    <p class="ft-tcard__love">Con amor,</p>
                    <p class="ft-tcard__names">{{ a.title }}</p>
                    @if (date()) {
                      <p class="ft-tcard__date">{{ date() }}</p>
                    }
                  </div>
                </div>
              </section>
            }
          </div>
          <p class="ft-sheet__note">{{ displayUrl() }} · cortá por la línea punteada</p>
        </div>
      </div>
    } @else {
      <div class="ft-loading">{{ error() || 'Preparando tus tarjetas…' }}</div>
    }
  </div>
  `,
})
export class TarjetaComponent implements OnInit {
  private photos = inject(PhotosService);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);

  cards = [1, 2];
  album = signal<PortalAlbum | null>(null);
  error = signal('');

  sprig: SafeHtml = this.sanitizer.bypassSecurityTrustHtml(
    `<svg viewBox="0 0 160 90" fill="none" stroke="#4B5A2A" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SPRIG}</svg>`);

  date = computed(() => weddingDate(this.album()?.event_date));
  monogram = computed(() => {
    const a = this.album();
    return a ? (a.monogram || initials(a.title)).replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '') : '';
  });
  url = computed(() => {
    const a = this.album();
    return a ? this.photos.guestUrl(a.slug) : '';
  });
  displayUrl = computed(() => this.url().replace(/^https?:\/\//, ''));
  camera = computed<SafeHtml>(() => {
    const url = this.url();
    if (!url) return '';
    const m = qrModules(url);
    const n = m.length;
    const qr = `<svg x="107" y="92" width="106" height="106" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Código QR para subir fotos">` +
      `<rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#FFFFFF"/>` +
      `<path shape-rendering="crispEdges" fill="#2F3820" d="${pathData(m)}"/>` +
      `<circle cx="${n / 2}" cy="${n / 2}" r="${(n * 0.145).toFixed(2)}" fill="#FFFFFF" stroke="#4B5A2A" stroke-width="${(n * 0.018).toFixed(2)}"/>` +
      `<text x="${n / 2}" y="${(n / 2 + n * 0.012).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="'Great Vibes', cursive" font-size="${(n * 0.135).toFixed(2)}" fill="#4B5A2A">${this.monogram()}</text></svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 320 250" fill="none" stroke="#2F3820" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="${CAMERA}"/><path d="M36 50V44Q36 40 40 40H62Q66 40 66 44V50"/><circle cx="272" cy="78" r="9"/>` +
      `<circle cx="160" cy="145" r="73" stroke="#9AA67D" stroke-width="0.8" stroke-dasharray="2 3"/>` +
      `<g stroke="none">${qr}</g></svg>`);
  });

  async ngOnInit() {
    if (!this.photos.token) {
      this.router.navigate(['/fotos']);
      return;
    }
    try {
      this.album.set(await this.photos.portal());
      try { await (document as any).fonts?.ready; } catch { }
      setTimeout(() => this.print(), 700);
    } catch (e) {
      this.error.set(photoError(e));
    }
  }

  print() {
    window.print();
  }
}
