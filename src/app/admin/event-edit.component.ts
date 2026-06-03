import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../core/supabase.service';
import { EventData, Guest, Rsvp } from '../core/models';
import { PRESETS } from '../core/presets';

@Component({
  selector: 'app-event-edit',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './event-edit.component.html',
  styleUrls: ['./event-edit.component.scss'],
})
export class EventEditComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  sb = inject(SupabaseService);

  presets = PRESETS;
  origin = typeof location !== 'undefined' ? location.origin : '';
  tab = signal<'detalles' | 'invitados' | 'confirmaciones'>('detalles');

  isNew = false;
  saving = false;
  saved = false;
  loadError = '';
  ev: EventData = this.blank();

  guests = signal<Guest[]>([]);
  newGuest: Guest = { event_id: '', name: '', invited_seats: 1 };
  rsvps = signal<Rsvp[]>([]);

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!this.sb.configured) { this.loadError = 'Supabase no está configurado.'; return; }
    if (id === 'new' || !id) {
      this.isNew = true;
      return;
    }
    try {
      const e = await this.sb.getEvent(id);
      if (e) { this.ev = e; this.newGuest.event_id = e.id!; await this.loadGuests(); await this.loadRsvps(); }
    } catch (err: any) { this.loadError = err?.message || 'No se pudo cargar el evento.'; }
  }

  blank(): EventData {
    return {
      slug: '', presetId: 'boda-marfil', category: 'boda', title: '', subtitle: '',
      hosts: '', message: '', eventDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 16),
      rsvpDeadline: '', heroImage: '', venueName: '', venueAddress: '', venueCity: '',
      mapUrl: '', mapEmbed: '', itinerary: [], gallery: [],
      showGallery: true, showMap: true, showRsvp: true, showCountdown: true, showGifts: false,
      status: 'draft', clientName: '', clientPhone: '',
    };
  }

  onPresetChange() {
    const p = PRESETS.find(x => x.id === this.ev.presetId);
    if (p) {
      this.ev.category = p.category;
      if (!this.ev.heroImage) this.ev.heroImage = p.heroImage;
    }
  }

  slugify(s: string) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 40);
  }

  /** Token aleatorio no adivinable (privacidad del link) */
  private secretToken(len = 12): string {
    const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
    const arr = new Uint32Array(len);
    (crypto as any).getRandomValues(arr);
    return Array.from(arr, n => chars[n % chars.length]).join('');
  }

  async save() {
    if (!this.ev.title.trim()) return;
    this.saving = true; this.saved = false; this.loadError = '';
    try {
      // Slug = nombre legible + token secreto (link privado, no adivinable)
      if (!this.ev.slug) this.ev.slug = this.slugify(this.ev.title) + '-' + this.secretToken();
      if (this.isNew) this.ev.owner_id = this.sb.session()?.user.id;
      // normaliza fecha (input datetime-local => ISO)
      const payload: EventData = { ...this.ev, eventDate: new Date(this.ev.eventDate).toISOString() };
      const res = await this.sb.upsertEvent(payload);
      this.ev = { ...res, eventDate: new Date(res.eventDate).toISOString().slice(0, 16) };
      this.isNew = false;
      this.newGuest.event_id = this.ev.id!;
      this.saved = true;
      setTimeout(() => (this.saved = false), 2000);
    } catch (e: any) {
      this.loadError = e?.message || 'No se pudo guardar.';
    } finally {
      this.saving = false;
    }
  }

  async remove() {
    if (!this.ev.id || !confirm('¿Eliminar este evento y todos sus datos?')) return;
    await this.sb.deleteEvent(this.ev.id);
    this.router.navigate(['/admin']);
  }

  // -------- invitados --------
  async loadGuests() { if (this.ev.id) this.guests.set(await this.sb.listGuests(this.ev.id)); }
  async addGuest() {
    if (!this.newGuest.name.trim() || !this.ev.id) return;
    await this.sb.upsertGuest({ ...this.newGuest, event_id: this.ev.id });
    this.newGuest = { event_id: this.ev.id, name: '', invited_seats: 1 };
    await this.loadGuests();
  }
  async delGuest(g: Guest) { if (g.id) { await this.sb.deleteGuest(g.id); await this.loadGuests(); } }

  // -------- confirmaciones --------
  async loadRsvps() { if (this.ev.id) this.rsvps.set(await this.sb.listRsvps(this.ev.id)); }
  async delRsvp(r: Rsvp) { if (r.id) { await this.sb.deleteRsvp(r.id); await this.loadRsvps(); } }
  get attendingTotal() { return this.rsvps().filter(r => r.attending).reduce((s, r) => s + (r.party_size || 1), 0); }
  get declined() { return this.rsvps().filter(r => !r.attending).length; }

  setTab(t: 'detalles' | 'invitados' | 'confirmaciones') {
    this.tab.set(t);
    if (t === 'invitados') this.loadGuests();
    if (t === 'confirmaciones') this.loadRsvps();
  }
}
