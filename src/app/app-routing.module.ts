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
    path: 'f/:slug',
    loadComponent: () => import('./pages/fotos/subir.component').then(m => m.SubirComponent),
  },
  {
    path: 'fotos',
    loadComponent: () => import('./pages/fotos/portal-login.component').then(m => m.PortalLoginComponent),
  },
  {
    path: 'fotos/panel',
    loadComponent: () => import('./pages/fotos/portal.component').then(m => m.PortalComponent),
  },
  {
    path: 'fotos/tarjeta',
    loadComponent: () => import('./pages/fotos/tarjeta.component').then(m => m.TarjetaComponent),
  },
  {
    path: 'privacidad',
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { page: 'privacidad' },
  },
  {
    path: 'terminos',
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { page: 'terminos' },
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./admin/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'admin/restablecer',
    loadComponent: () => import('./admin/reset-password.component').then(m => m.ResetPasswordComponent),
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin.component').then(m => m.AdminComponent),
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./admin/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'evento/:id', loadComponent: () => import('./admin/event-edit.component').then(m => m.EventEditComponent) },
      { path: 'muestras', loadComponent: () => import('./admin/shares.component').then(m => m.SharesComponent) },
      { path: 'fotos', loadComponent: () => import('./admin/albums.component').then(m => m.AlbumsComponent) },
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
