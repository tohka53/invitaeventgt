import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SupabaseService } from '../core/supabase.service';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <div class="admin">
    <aside class="side">
      <a class="side__logo" routerLink="/">{{ brand }}</a>
      <nav class="side__nav">
        <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Eventos</a>
        <a routerLink="/admin/muestras" routerLinkActive="active">Muestras / Códigos</a>
        <a routerLink="/admin/fotos" routerLinkActive="active">Álbumes de fotos</a>
        <a routerLink="/plantillas" target="_blank">Catálogo completo ↗</a>
      </nav>
      <button class="side__out" (click)="logout()">Cerrar sesión</button>
    </aside>
    <main class="main"><router-outlet></router-outlet></main>
  </div>
  `,
  styles: [`
    .admin { display: grid; grid-template-columns: 230px 1fr; min-height: 100vh; font-family: 'Montserrat', sans-serif; background: #f8f3ea; }
    .side { background: #2b2521; color: #fff; padding: 1.6rem 1.2rem; display: flex; flex-direction: column; gap: 1.4rem; }
    .side__logo { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; color: #fff; text-decoration: none; }
    .side__nav { display: flex; flex-direction: column; gap: .3rem; flex: 1; }
    .side__nav a { color: rgba(255,255,255,.78); text-decoration: none; padding: .6rem .8rem; border-radius: 8px; font-size: .92rem; }
    .side__nav a:hover { background: rgba(255,255,255,.08); color: #fff; }
    .side__nav a.active { background: #c1a06a; color: #fff; }
    .side__out { background: none; border: 1px solid rgba(255,255,255,.3); color: #fff; padding: .6rem; border-radius: 8px; cursor: pointer; font-size: .85rem; }
    .side__out:hover { background: rgba(255,255,255,.1); }
    .main { padding: 1.8rem clamp(1rem,3vw,2.4rem); overflow-x: hidden; }
    @media (max-width: 720px) { .admin { grid-template-columns: 1fr; } .side { flex-direction: row; align-items: center; flex-wrap: wrap; }
      .side__nav { flex-direction: row; } }
  `],
})
export class AdminComponent {
  sb = inject(SupabaseService);
  router = inject(Router);
  brand = environment.brand;

  async logout() {
    await this.sb.signOut();
    this.router.navigate(['/admin/login']);
  }
}
