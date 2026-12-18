import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import {
  PROVIDER_NAMES,
  PhotoProvider,
  PhotosService,
  PortalAlbum,
  PortalPhoto,
  formatDate,
  initials,
  photoError,
} from '../../core/photos.service';
import { downloadBlob, qrPng, qrSvg } from '../../core/qr';

@Component({
  selector: 'app-fotos-portal',
  standalone: true,
  templateUrl: './portal.component.html',
})
export class PortalComponent implements OnInit {
  private photos = inject(PhotosService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private sanitizer = inject(DomSanitizer);

  names = PROVIDER_NAMES;
  album = signal<PortalAlbum | null>(null);
  provider = signal<PhotoProvider>('google');
  gallery = signal<PortalPhoto[]>([]);
  galleryTotal = signal(0);
  banner = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);
  busy = signal('');
  copied = signal(false);

  monogram = computed(() => {
    const a = this.album();
    return a ? (a.monogram || initials(a.title)) : '';
  });
  guestUrl = computed(() => {
    const a = this.album();
    return a ? this.photos.guestUrl(a.slug) : '';
  });
  displayUrl = computed(() => this.guestUrl().replace(/^https?:\/\//, ''));
  qr = computed<SafeHtml>(() => {
    const url = this.guestUrl();
    return url ? this.sanitizer.bypassSecurityTrustHtml(qrSvg(url, { monogram: this.monogram() })) : '';
  });
  expires = computed(() => {
    const a = this.album();
    return a ? formatDate(a.expires_at) : '';
  });

  async ngOnInit() {
    if (!this.photos.token) {
      this.router.navigate(['/fotos']);
      return;
    }
    const q = this.route.snapshot.queryParamMap;
    const connected = q.get('conectado') as PhotoProvider | null;
    const err = q.get('error');
    if (connected && this.names[connected]) {
      this.banner.set({ kind: 'ok', text: `¡Listo! ${this.names[connected]} quedó conectado. Las fotos se van a copiar a tu carpeta automáticamente.` });
    } else if (err) {
      this.banner.set({
        kind: 'error',
        text: err === 'denied'
          ? 'Cancelaste la conexión. Podés intentarlo de nuevo cuando quieras.'
          : 'No pudimos conectar tu cuenta. Intentá de nuevo en un momento.',
      });
    }
    if (connected || err) this.router.navigate([], { queryParams: {}, replaceUrl: true });
    await this.load();
  }

  private async load() {
    try {
      const a = await this.photos.portal();
      this.album.set(a);
      if (a.provider) this.provider.set(a.provider);
      await this.loadGallery(true);
    } catch (e) {
      if (String((e as any)?.message ?? e).includes('invalid_session')) {
        this.photos.setToken(null);
        this.router.navigate(['/fotos']);
        return;
      }
      this.banner.set({ kind: 'error', text: photoError(e) });
    }
  }

  async loadGallery(reset = false) {
    try {
      const res = await this.photos.photos(reset ? 0 : this.gallery().length);
      this.gallery.set(reset ? res.items : [...this.gallery(), ...res.items]);
      this.galleryTotal.set(res.total);
    } catch {
      if (reset) {
        this.gallery.set([]);
        this.galleryTotal.set(0);
      }
    }
  }

  choose(p: PhotoProvider) {
    if (!this.album()?.connected) this.provider.set(p);
  }

  async connect() {
    this.busy.set('connect');
    this.banner.set(null);
    try {
      location.href = await this.photos.connectUrl(this.provider());
    } catch (e) {
      this.banner.set({ kind: 'error', text: photoError(e) });
      this.busy.set('');
    }
  }

  async disconnect() {
    if (!confirm('¿Desconectar tu cuenta? Las fotos nuevas se quedarán guardadas aquí hasta que vuelvas a conectar una.')) return;
    this.busy.set('disconnect');
    try {
      await this.photos.disconnect();
      await this.load();
    } catch (e) {
      this.banner.set({ kind: 'error', text: photoError(e) });
    } finally {
      this.busy.set('');
    }
  }

  async toggleOpen() {
    const a = this.album();
    if (!a) return;
    const next = !a.uploads_open;
    this.album.set({ ...a, uploads_open: next });
    try {
      await this.photos.setOpen(next);
    } catch (e) {
      this.album.set({ ...a });
      this.banner.set({ kind: 'error', text: photoError(e) });
    }
  }

  copy() {
    navigator.clipboard?.writeText(this.guestUrl());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1600);
  }

  shareWhatsApp() {
    const a = this.album();
    const text = `¡Compartí tus fotos de la boda de ${a?.title ?? ''}! Subilas aquí: ${this.guestUrl()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  async downloadPng() {
    const a = this.album();
    if (!a) return;
    this.busy.set('png');
    try {
      downloadBlob(await qrPng(this.guestUrl(), { monogram: this.monogram(), size: 2000 }), `qr-${a.slug}.png`);
    } finally {
      this.busy.set('');
    }
  }

  downloadSvg() {
    const a = this.album();
    if (!a) return;
    const svg = qrSvg(this.guestUrl(), { monogram: this.monogram() });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `qr-${a.slug}.svg`);
  }

  openCard() {
    window.open('/fotos/tarjeta', '_blank', 'noopener');
  }

  async logout() {
    await this.photos.logout();
    this.router.navigate(['/fotos']);
  }

  shortDate(iso: string): string {
    return new Date(iso).toLocaleString('es-GT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
}
