import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { PhotosService, PortalAlbum, initials, photoError } from '../../core/photos.service';
import { qrSvg } from '../../core/qr';

@Component({
  selector: 'app-fotos-tarjeta',
  standalone: true,
  template: `
  <div class="ft">
    <div class="ft-print-bar">
      <span>Hoja carta · imprimí al 100 % (sin ajustar a página) y doblá por la línea punteada. Para PDF elegí "Guardar como PDF".</span>
      <button type="button" class="ft-btn ft-btn--sm" style="background:#fff;color:#2F3820" (click)="print()">Imprimir / guardar PDF</button>
    </div>
    @if (album(); as a) {
      <div class="ft-print-stage">
        <div class="ft-tent">
          @for (pos of faces; track pos) {
            <section class="ft-tent__face" [class.ft-tent__face--top]="pos === 'top'" [class.ft-tent__face--bottom]="pos === 'bottom'">
              <div class="ft-tent__in">
                <div class="ft-tent__text">
                  <span class="ft-mono ft-tent__mono">{{ monogram() }}</span>
                  <p class="ft-tent__names">{{ a.title }}</p>
                  <svg width="120" height="20" viewBox="0 0 140 24" fill="none" stroke="#9AA67D" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M8 12H58M82 12h50"/><path d="M58 12c-6-7-15-8-21-5 5 6 13 8 21 5z"/><path d="M82 12c6-7 15-8 21-5-5 6-13 8-21 5z"/><path d="M58 12c-6 7-15 8-21 5 5-6 13-8 21-5z"/><path d="M82 12c6 7 15 8 21 5-5-6-13-8-21-5z"/><circle cx="70" cy="12" r="3" fill="#9AA67D" stroke="none"/></svg>
                  <h1 class="ft-tent__title">Compartí tus fotos</h1>
                  <p class="ft-tent__body">Escaneá el código con la cámara de tu celular y subí las fotos que tomaste hoy.</p>
                  <p class="ft-tent__caps">Hasta {{ a.max_per_batch }} por carga · Sin apps</p>
                </div>
                <div class="ft-tent__qr">
                  <div class="ft-qr" [innerHTML]="qr()"></div>
                  <p class="ft-tent__url">{{ displayUrl() }}</p>
                </div>
              </div>
            </section>
          }
          <div class="ft-tent__fold" aria-hidden="true"></div>
        </div>
      </div>
    } @else {
      <div class="ft-loading">{{ error() || 'Preparando tu tarjeta…' }}</div>
    }
  </div>
  `,
})
export class TarjetaComponent implements OnInit {
  private photos = inject(PhotosService);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);

  faces: ('top' | 'bottom')[] = ['top', 'bottom'];
  album = signal<PortalAlbum | null>(null);
  error = signal('');

  monogram = computed(() => {
    const a = this.album();
    return a ? (a.monogram || initials(a.title)) : '';
  });
  url = computed(() => {
    const a = this.album();
    return a ? this.photos.guestUrl(a.slug) : '';
  });
  displayUrl = computed(() => this.url().replace(/^https?:\/\//, ''));
  qr = computed<SafeHtml>(() =>
    this.url() ? this.sanitizer.bypassSecurityTrustHtml(qrSvg(this.url(), { monogram: this.monogram() })) : '');

  async ngOnInit() {
    if (!this.photos.token) {
      this.router.navigate(['/fotos']);
      return;
    }
    try {
      this.album.set(await this.photos.portal());
      try { await (document as any).fonts?.ready; } catch { }
      setTimeout(() => this.print(), 600);
    } catch (e) {
      this.error.set(photoError(e));
    }
  }

  print() {
    window.print();
  }
}
