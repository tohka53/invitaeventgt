import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../core/supabase.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="auth">
    <a class="auth__home" routerLink="/">← {{ brand }}</a>
    <form class="auth__card" (ngSubmit)="login()">
      <h1>Panel de gestión</h1>
      <p class="auth__sub">Ingresa para administrar tus invitaciones</p>

      <div class="warn" *ngIf="!sb.configured">
        ⚠ Supabase no está configurado. Edita <code>src/environments/environment.ts</code> con tu URL y Anon Key.
      </div>

      <input type="email" placeholder="Correo" [(ngModel)]="email" name="email" required autocomplete="username">
      <input *ngIf="!resetMode" type="password" placeholder="Contraseña" [(ngModel)]="password" name="password" required autocomplete="current-password">
      <p class="auth__err" *ngIf="error">{{ error }}</p>
      <p class="auth__ok" *ngIf="info">{{ info }}</p>
      <button class="auth__btn" type="submit" [disabled]="loading || !sb.configured">
        {{ loading ? (resetMode ? 'Enviando…' : 'Ingresando…') : (resetMode ? 'Enviar enlace de recuperación' : 'Ingresar') }}
      </button>
      <button type="button" class="auth__link" (click)="toggleReset()">
        {{ resetMode ? '← Volver a ingresar' : '¿Olvidaste tu contraseña?' }}
      </button>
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
    .auth__sub { text-align: center; color: #8a7e72; font-size: .9rem; margin-top: -.5rem; }
    input { padding: .85rem 1rem; border: 1px solid #e3d6bf; border-radius: 10px; font-size: .95rem; }
    input:focus { outline: none; border-color: #c1a06a; }
    .auth__btn { background: #c1a06a; color: #fff; border: 0; border-radius: 10px; padding: .9rem; cursor: pointer; font-size: .95rem;
      letter-spacing: .05em; }
    .auth__btn:disabled { opacity: .6; }
    .auth__err { color: #b14b4b; font-size: .85rem; margin: 0; }
    .auth__ok { color: #2b6b3a; background: #f3f7f2; border: 1px solid #cfe3d2; font-size: .85rem; margin: 0; padding: .7rem; border-radius: 10px; }
    .auth__link { background: none; border: 0; color: #8a7e72; font-size: .85rem; cursor: pointer; text-decoration: underline; padding: 0; align-self: center; }
    .warn { background: #fdf3e3; border: 1px solid #e9d4a8; color: #8a6d2f; font-size: .8rem; padding: .7rem; border-radius: 10px; }
    code { background: rgba(0,0,0,.06); padding: 0 .25rem; border-radius: 4px; }
  `],
})
export class LoginComponent {
  sb = inject(SupabaseService);
  router = inject(Router);
  brand = environment.brand;
  email = ''; password = ''; loading = false; error = ''; info = ''; resetMode = false;

  toggleReset() {
    this.resetMode = !this.resetMode;
    this.error = '';
    this.info = '';
  }

  private networkError(e: any): string {
    const m = String(e?.message ?? e ?? '');
    return /Failed to fetch|NetworkError|Load failed|fetch/i.test(m)
      ? 'No hay conexión con Supabase. Revisa que el proyecto esté activo (no pausado) en supabase.com.'
      : (m || 'Error al ingresar.');
  }

  async login() {
    if (!this.sb.configured) return;
    if (this.resetMode) return this.sendReset();
    this.loading = true; this.error = ''; this.info = '';
    try {
      const { error } = await this.sb.signIn(this.email, this.password);
      if (error) {
        this.error = error.status === 0 || /fetch/i.test(error.message) ? this.networkError(error) : 'Credenciales inválidas.';
        return;
      }
      this.router.navigate(['/admin']);
    } catch (e: any) {
      this.error = this.networkError(e);
    } finally {
      this.loading = false;
    }
  }

  async sendReset() {
    if (!this.email.trim()) { this.error = 'Escribe tu correo.'; return; }
    this.loading = true; this.error = ''; this.info = '';
    try {
      const { error } = await this.sb.api.auth.resetPasswordForEmail(this.email.trim(), {
        redirectTo: `${location.origin}/admin/restablecer`,
      });
      if (error) throw error;
      this.info = 'Si el correo existe, te llegó un enlace para crear una contraseña nueva. Revisa también spam.';
    } catch (e: any) {
      this.error = this.networkError(e);
    } finally {
      this.loading = false;
    }
  }
}
