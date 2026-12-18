import { Component, inject } from '@angular/core';
import { NavigationError, Router } from '@angular/router';

const RELOAD_KEY = 'chunk_reload_at';
const CHUNK_ERROR = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Expected a JavaScript/i;

@Component({
  selector: 'app-root',
  template: '<router-outlet></router-outlet>',
})
export class AppComponent {
  constructor() {
    inject(Router).events.subscribe(e => {
      if (!(e instanceof NavigationError) || !CHUNK_ERROR.test(String(e.error?.message ?? e.error))) return;
      let last = 0;
      try { last = Number(sessionStorage.getItem(RELOAD_KEY) || 0); } catch { }
      if (Date.now() - last < 15000) return;
      try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); } catch { }
      location.assign(e.url);
    });
  }
}
