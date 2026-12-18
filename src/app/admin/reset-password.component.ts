import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../core/supabase.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
  <div class="auth">
    <a class="auth__home" routerLink="/admin/login">← {{ brand }}</a>
    <form class="auth__card" (ngSubmit)="save()">
      <h1>Nueva contraseña</h1>
      @if (ready()) {
        <p class="auth__sub">Escribe tu nueva contraseña (mínimo 8 caracteres).</p>
        <input type="password" placeholder="Nueva contraseña" [(ngModel)]="password" name="password" required minlength="8" autocomplete="new-password">
        <input type="password" placeholder="Repetir contraseña" [(ngModel)]="confirm" name="confirm" required autocomplete="new-password">
        @if (error()) { <p class="auth__err">{{ error() }}</p> }
        <button class="auth__btn" type="submit" [disabled]="loading()">{{ loading() ? 'Guardando…' : 'Guardar y entrar' }}</button>
      } @else {
        <p class="auth__sub">{{ error() || 'Validando el enlace…' }}</p>
        @if (error()) { <a class="auth__btn" routerLink="/admin/login">Pedir otro enlace</a> }
      }
    </form>
  </div>
  `,
  styles: [`
    .auth { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2rem;
      background: #f8f3ea; font-family: 'Montserrat', sans-serif; padding: 1.5rem; }
    .auth__home { color: #8a7e72; text-decoration: none; font-size: .9rem; }
    .auth__card { background: #fff; border: 1px solid #e3d6bf; border-radius: 20px; padding: 2.4rem 2rem; width: 100%; max-width: 380px;
      display: flex; flex-direction: column; gap: .9rem; box-shadow: 0 24px 50px rgba(0,0,0,.07); }
    h1 { font-family: 'Cormorant Garamond', serif; font-size: 1.7rem; text-align: center; color: #2b2521; }
    .auth__sub { text-align: center; color: #8a7e72; font-size: .9rem; }
    input { padding: .85rem 1rem; border: 1px solid #e3d6bf; border-radius: 10px; font-size: .95rem; }
    input:focus { outline: none; border-color: #c1a06a; }
    .auth__btn { background: #c1a06a; color: #fff; border: 0; border-radius: 10px; padding: .9rem; cursor: pointer; font-size: .95rem;
      letter-spacing: .05em; text-align: center; text-decoration: none; }
    .auth__btn:disabled { opacity: .6; }
    .auth__err { color: #b14b4b; font-size: .85rem; margin: 0; }
  `],
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private sb = inject(SupabaseService);
  private router = inject(Router);
  brand = environment.brand;

  password = '';
  confirm = '';
  ready = signal(false);
  loading = signal(false);
  error = signal('');
  private unsub: (() => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  async ngOnInit() {
    if (!this.sb.configured) { this.error.set('Supabase no está configurado.'); return; }
    const auth = this.sb.api.auth;
    const { data } = auth.onAuthStateChange((event, session) => {
      if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) this.ready.set(true);
    });
    this.unsub = () => data.subscription.unsubscribe();
    const { data: s } = await auth.getSession();
    if (s.session) this.ready.set(true);
    const hashError = new URLSearchParams(location.hash.replace(/^#/, '')).get('error_description');
    if (hashError) this.error.set('El enlace venció o ya se usó. Pide uno nuevo.');
    this.timer = setTimeout(() => {
      if (!this.ready() && !this.error()) this.error.set('El enlace venció o ya se usó. Pide uno nuevo.');
    }, 6000);
  }

  ngOnDestroy() {
    this.unsub?.();
    if (this.timer) clearTimeout(this.timer);
  }

  async save() {
    if (this.password.length < 8) { this.error.set('Usa al menos 8 caracteres.'); return; }
    if (this.password !== this.confirm) { this.error.set('Las contraseñas no coinciden.'); return; }
    this.loading.set(true);
    this.error.set('');
    try {
      const { error } = await this.sb.api.auth.updateUser({ password: this.password });
      if (error) throw error;
      this.router.navigate(['/admin']);
    } catch (e: any) {
      this.error.set(e?.message || 'No se pudo guardar la contraseña.');
    } finally {
      this.loading.set(false);
    }
  }
}
