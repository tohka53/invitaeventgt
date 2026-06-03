import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { EventData, Rsvp, ThemePreset } from '../../core/models';
import { getPreset } from '../../core/presets';
import { SupabaseService } from '../../core/supabase.service';
import { sampleEvent } from './sample';

interface Countdown { dias: number; horas: number; minutos: number; segundos: number; }

@Component({
  selector: 'app-invitation',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './invitation.component.html',
  styleUrls: ['./invitation.component.scss'],
})
export class InvitationComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private sb = inject(SupabaseService);
  private sanitizer = inject(DomSanitizer);

  ev!: EventData;
  preset!: ThemePreset;
  live = false;          // true = invitación real (Supabase), false = vista previa
  loading = true;
  notFound = false;
  isLoading = true;      // overlay de entrada

  countdown: Countdown = { dias: 0, horas: 0, minutos: 0, segundos: 0 };
  private timer: any;

  // Fecha
  dateLong = ''; weekday = ''; day = ''; month = ''; year = '';
  mapSafe: SafeResourceUrl | null = null;

  // Galería
  lightbox = false; current = 0;

  // RSVP
  rsvp: Rsvp = this.blankRsvp();
  sending = false; sent = false; rsvpError = '';

  ngOnInit() {
    this.route.data.subscribe(d => (this.live = d['live'] === true));
    this.route.paramMap.subscribe(pm => {
      const key = pm.get('presetId') || pm.get('slug') || '';
      this.live ? this.loadLive(key) : this.loadPreview(key);
    });
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private blankRsvp(): Rsvp {
    return { event_id: '', name: '', email: '', phone: '', attending: true, party_size: 1, dietary: '', message: '' };
  }

  // ---------- carga ----------
  private loadPreview(presetId: string) {
    const p = getPreset(presetId) || getPreset('boda-marfil')!;
    this.preset = p;
    this.ev = sampleEvent(p);
    this.afterLoad();
  }

  private async loadLive(slug: string) {
    try {
      if (!this.sb.configured) { this.notFound = true; this.loading = false; return; }
      const ev = await this.sb.getEventBySlug(slug);
      if (!ev) { this.notFound = true; this.loading = false; return; }
      this.ev = ev;
      this.preset = getPreset(ev.presetId) || getPreset('boda-marfil')!;
      this.rsvp.event_id = ev.id!;
      this.afterLoad();
    } catch {
      this.notFound = true; this.loading = false;
    }
  }

  private afterLoad() {
    this.loading = false;
    this.initDates();
    this.initMap();
    this.startCountdown();
    setTimeout(() => (this.isLoading = false), 1400);
  }

  // ---------- tema (CSS vars) ----------
  get themeStyle(): Record<string, string> {
    const c = { ...this.preset.colors, ...(this.ev.themeOverride || {}) };
    const f = this.preset.fonts;
    return {
      '--c-bg': c.bg,
      '--c-surface': c.surface,
      '--c-primary': c.primary,
      '--c-accent': c.accent,
      '--c-text': c.text,
      '--c-muted': c.muted,
      '--c-overlay': c.heroOverlay,
      '--f-display': `'${f.display}', cursive`,
      '--f-heading': `'${f.heading}', serif`,
      '--f-body': `'${f.body}', sans-serif`,
    };
  }

  // ---------- fechas ----------
  private initDates() {
    const d = new Date(this.ev.eventDate);
    const loc = 'es-GT';
    this.dateLong = d.toLocaleDateString(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    this.weekday = this.cap(d.toLocaleDateString(loc, { weekday: 'long' }));
    this.day = d.getDate().toString();
    this.month = this.cap(d.toLocaleDateString(loc, { month: 'long' }));
    this.year = d.getFullYear().toString();
  }
  private cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

  private initMap() {
    if (this.ev.mapEmbed) this.mapSafe = this.sanitizer.bypassSecurityTrustResourceUrl(this.ev.mapEmbed);
  }

  // ---------- countdown ----------
  private startCountdown() {
    const tick = () => {
      const diff = new Date(this.ev.eventDate).getTime() - Date.now();
      if (diff <= 0) { this.countdown = { dias: 0, horas: 0, minutos: 0, segundos: 0 }; return; }
      this.countdown = {
        dias: Math.floor(diff / 86400000),
        horas: Math.floor((diff % 86400000) / 3600000),
        minutos: Math.floor((diff % 3600000) / 60000),
        segundos: Math.floor((diff % 60000) / 1000),
      };
    };
    tick();
    this.timer = setInterval(tick, 1000);
  }

  // ---------- galería ----------
  openLightbox(i: number) { this.current = i; this.lightbox = true; }
  closeLightbox() { this.lightbox = false; }
  prev(e: Event) { e.stopPropagation(); const n = this.ev.gallery!.length; this.current = (this.current - 1 + n) % n; }
  next(e: Event) { e.stopPropagation(); const n = this.ev.gallery!.length; this.current = (this.current + 1) % n; }

  // ---------- RSVP ----------
  async submit() {
    if (!this.rsvp.name.trim()) return;
    this.sending = true; this.rsvpError = '';
    try {
      if (this.live && this.sb.configured) {
        await this.sb.submitRsvp({ ...this.rsvp, event_id: this.ev.id! });
      } else {
        await new Promise(r => setTimeout(r, 900)); // demo
      }
      this.sent = true;
    } catch (e: any) {
      this.rsvpError = e?.message || 'No se pudo enviar. Intenta de nuevo.';
    } finally {
      this.sending = false;
    }
  }

  get initials(): string {
    const t = (this.ev.title || '').trim();
    const parts = t.split(/&| y | and |\+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return (parts[0][0] + ' & ' + parts[1][0]).toUpperCase();
    }
    const words = t.replace(/[^a-zA-ZÀ-ÿ ]/g, '').trim().split(/\s+/).filter(Boolean);
    return ((words[0]?.[0] || '') + (words[1]?.[0] || '')).toUpperCase() || (t[0] || 'E').toUpperCase();
  }

  get whatsappShare(): string {
    const url = typeof location !== 'undefined' ? location.href : '';
    return `https://wa.me/?text=${encodeURIComponent(this.ev.title + ' — ' + url)}`;
  }
}
