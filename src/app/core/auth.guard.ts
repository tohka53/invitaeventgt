import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { ShareAccessService } from './share-access.service';

export const authGuard: CanActivateFn = () => {
  const sb = inject(SupabaseService);
  const router = inject(Router);
  if (sb.isLoggedIn()) return true;
  router.navigate(['/admin/login']);
  return false;
};

/** Permite ver el preview de una plantilla solo si: eres admin, o tienes un código válido que la incluye. */
export const previewGuard: CanActivateFn = (route) => {
  const sb = inject(SupabaseService);
  const share = inject(ShareAccessService);
  const router = inject(Router);
  const presetId = route.paramMap.get('presetId') || '';
  if (sb.isLoggedIn()) return true;
  if (share.isAllowed(presetId)) return true;
  router.navigate(['/ver']);
  return false;
};
