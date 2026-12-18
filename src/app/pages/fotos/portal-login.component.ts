import { AfterViewInit, Component, ElementRef, OnInit, QueryList, ViewChildren, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PhotosService, photoError } from '../../core/photos.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-fotos-portal-login',
  standalone: true,
  template: `
  <div class="ft ft-split">
    <aside class="ft-split__aside">
      <p class="ft-caps ft-split__brand">Portal de los novios</p>
      <div style="display:flex;flex-direction:column;align-items:flex-start;gap:22px">
        <div class="ft-ring">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="12" cy="12.5" r="3.6"/><path d="M8 5l1.5-2h5L16 5"/></svg>
        </div>
        <p class="ft-split__names">Tus fotos, en un solo lugar</p>
        <p class="ft-split__tag">Todas las fotos de tus invitados, en tu nube, sin perseguir a nadie por WhatsApp.</p>
      </div>
      <p class="ft-split__foot">Un servicio de {{ brand }} · <a href="/privacidad" style="color:inherit">Privacidad</a> · <a href="/terminos" style="color:inherit">Términos</a></p>
    </aside>

    <main class="ft-split__main">
      <form class="ft-login" (submit)="submit($event)">
        <div style="display:flex;flex-direction:column;gap:10px">
          <p class="ft-eyebrow">Acceso con código</p>
          <h1 class="ft-h1">Ingresá tu código</h1>
          <p class="ft-sub" style="font-size:15px;line-height:1.6">Es el código de 6 dígitos que te enviamos al contratar. Funciona durante un mes exacto desde el día en que se generó.</p>
        </div>

        <fieldset style="border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:10px">
          <legend class="ft-label" style="padding:0;margin-bottom:10px">Código de acceso</legend>
          <div class="ft-code">
            @for (d of digits(); track $index) {
              <input #digit type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="1"
                     [attr.aria-label]="'Dígito ' + ($index + 1)" [value]="d"
                     (input)="onInput($index, $event)" (keydown)="onKey($index, $event)" (paste)="onPaste($event)">
            }
          </div>
        </fieldset>

        <button type="submit" class="ft-btn ft-btn--block" [disabled]="loading() || code().length !== 6">
          {{ loading() ? 'Verificando…' : 'Entrar al portal' }}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>

        @if (error()) {
          <div class="ft-note ft-note--error" role="alert">{{ error() }}</div>
        }

        <div class="ft-note">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4B5A2A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>
          <span>Cuando el código vence se cierran el portal y la página de subida de fotos.</span>
        </div>
        <p class="ft-sub" style="font-size:13px">¿Perdiste tu código o ya venció? <a [href]="waLink" target="_blank" rel="noopener" style="font-weight:600">Escribinos</a></p>
      </form>
    </main>
  </div>
  `,
})
export class PortalLoginComponent implements OnInit, AfterViewInit {
  private photos = inject(PhotosService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  @ViewChildren('digit') inputs!: QueryList<ElementRef<HTMLInputElement>>;

  brand = environment.brand;
  waLink = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent('Hola, necesito ayuda con mi código del portal de fotos.')}`;
  digits = signal<string[]>(['', '', '', '', '', '']);
  loading = signal(false);
  error = signal('');

  code(): string {
    return this.digits().join('');
  }

  async ngOnInit() {
    const q = (this.route.snapshot.queryParamMap.get('codigo') ?? '').replace(/\D/g, '').slice(0, 6);
    if (q) this.digits.set(q.padEnd(6, ' ').split('').map(c => c.trim()));
    if (this.photos.token) {
      try {
        await this.photos.portal();
        this.router.navigate(['/fotos/panel']);
        return;
      } catch {
        this.photos.setToken(null);
      }
    }
    if (q.length === 6) this.login();
  }

  ngAfterViewInit() {
    const first = this.digits().findIndex(d => !d);
    setTimeout(() => this.focus(first === -1 ? 5 : first));
  }

  private focus(i: number) {
    const el = this.inputs?.get(i)?.nativeElement;
    if (el) { el.focus(); el.select(); }
  }

  private setDigit(i: number, v: string) {
    this.digits.update(list => list.map((d, idx) => (idx === i ? v : d)));
  }

  onInput(i: number, ev: Event) {
    const el = ev.target as HTMLInputElement;
    const v = el.value.replace(/\D/g, '');
    if (v.length > 1) {
      this.fill(i, v);
      return;
    }
    el.value = v;
    this.setDigit(i, v);
    this.error.set('');
    if (v && i < 5) this.focus(i + 1);
    if (this.code().length === 6) this.login();
  }

  onKey(i: number, ev: KeyboardEvent) {
    if (ev.key === 'Backspace' && !this.digits()[i] && i > 0) {
      ev.preventDefault();
      this.setDigit(i - 1, '');
      this.focus(i - 1);
    } else if (ev.key === 'ArrowLeft' && i > 0) {
      this.focus(i - 1);
    } else if (ev.key === 'ArrowRight' && i < 5) {
      this.focus(i + 1);
    }
  }

  onPaste(ev: ClipboardEvent) {
    const text = (ev.clipboardData?.getData('text') ?? '').replace(/\D/g, '');
    if (!text) return;
    ev.preventDefault();
    this.fill(0, text);
  }

  private fill(start: number, text: string) {
    const list = [...this.digits()];
    for (let k = 0; k < text.length && start + k < 6; k++) list[start + k] = text[k];
    this.digits.set(list);
    const next = list.findIndex(d => !d);
    this.focus(next === -1 ? 5 : next);
    if (this.code().length === 6) this.login();
  }

  submit(ev: Event) {
    ev.preventDefault();
    this.login();
  }

  async login() {
    if (this.loading() || this.code().length !== 6) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const ok = await this.photos.login(this.code());
      if (!ok) {
        this.error.set('Código inválido o vencido. Revisalo e intentá de nuevo.');
        this.digits.set(['', '', '', '', '', '']);
        setTimeout(() => this.focus(0));
        return;
      }
      this.router.navigate(['/fotos/panel']);
    } catch (e) {
      this.error.set(photoError(e));
    } finally {
      this.loading.set(false);
    }
  }
}
