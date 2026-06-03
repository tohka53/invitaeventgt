import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard, previewGuard } from './core/auth.guard';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent),
  },
  {
    // Acceso público por código (el cliente ingresa el código que generaste)
    path: 'ver',
    loadComponent: () => import('./pages/ver/ver.component').then(m => m.VerComponent),
  },
  {
    // Catálogo completo: SOLO admin (para que tú decidas qué compartir)
    path: 'plantillas',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/templates/templates.component').then(m => m.TemplatesComponent),
  },
  {
    // Vista previa de una plantilla: admin o código válido que la incluya
    path: 'p/:presetId',
    canActivate: [previewGuard],
    loadComponent: () => import('./pages/invitation/invitation.component').then(m => m.InvitationComponent),
    data: { live: false },
  },
  {
    // Invitación real de un cliente (datos de Supabase)
    path: 'i/:slug',
    loadComponent: () => import('./pages/invitation/invitation.component').then(m => m.InvitationComponent),
    data: { live: true },
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./admin/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin.component').then(m => m.AdminComponent),
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./admin/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'evento/:id', loadComponent: () => import('./admin/event-edit.component').then(m => m.EventEditComponent) },
      { path: 'muestras', loadComponent: () => import('./admin/shares.component').then(m => m.SharesComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    scrollPositionRestoration: 'enabled',
    anchorScrolling: 'enabled',
    scrollOffset: [0, 70],
  })],
  exports: [RouterModule],
})
export class AppRoutingModule { }
