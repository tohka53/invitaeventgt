import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient, Session } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { EventData, Guest, Rsvp, TemplateShare } from './models';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private client: SupabaseClient | null = null;
  readonly session = signal<Session | null>(null);
  readonly configured: boolean;

  constructor() {
    this.configured =
      !!environment.supabaseUrl &&
      !environment.supabaseUrl.includes('TU-PROYECTO') &&
      !!environment.supabaseAnonKey &&
      environment.supabaseAnonKey !== 'TU_ANON_KEY';

    if (this.configured) {
      this.client = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
      this.client.auth.getSession().then(({ data }) => this.session.set(data.session));
      this.client.auth.onAuthStateChange((_e, s) => this.session.set(s));
    }
  }

  private get db(): SupabaseClient {
    if (!this.client) throw new Error('Supabase no está configurado. Edita src/environments/environment.ts');
    return this.client;
  }

  get api(): SupabaseClient {
    return this.db;
  }

  // ---------------- AUTH ----------------
  async signIn(email: string, password: string) {
    return this.db.auth.signInWithPassword({ email, password });
  }
  async signOut() {
    if (this.client) await this.client.auth.signOut();
  }
  isLoggedIn(): boolean {
    return !!this.session();
  }

  // ---------------- EVENTS ----------------
  async listEvents(): Promise<EventData[]> {
    const { data, error } = await this.db.from('events').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as EventData[];
  }
  async getEvent(id: string): Promise<EventData | null> {
    const { data, error } = await this.db.from('events').select('*').eq('id', id).single();
    if (error) throw error;
    return data as EventData;
  }
  /** Carga pública de invitación por slug (para la página de invitado) */
  async getEventBySlug(slug: string): Promise<EventData | null> {
    const { data, error } = await this.db.from('events').select('*').eq('slug', slug).maybeSingle();
    if (error) throw error;
    return (data as EventData) ?? null;
  }
  async upsertEvent(ev: EventData): Promise<EventData> {
    const payload = { ...ev };
    const { data, error } = await this.db.from('events').upsert(payload).select().single();
    if (error) throw error;
    return data as EventData;
  }
  async deleteEvent(id: string) {
    const { error } = await this.db.from('events').delete().eq('id', id);
    if (error) throw error;
  }

  // ---------------- GUESTS ----------------
  async listGuests(eventId: string): Promise<Guest[]> {
    const { data, error } = await this.db.from('guests').select('*').eq('event_id', eventId).order('created_at');
    if (error) throw error;
    return (data ?? []) as Guest[];
  }
  async upsertGuest(g: Guest): Promise<Guest> {
    const { data, error } = await this.db.from('guests').upsert(g).select().single();
    if (error) throw error;
    return data as Guest;
  }
  async deleteGuest(id: string) {
    const { error } = await this.db.from('guests').delete().eq('id', id);
    if (error) throw error;
  }

  // ---------------- RSVP ----------------
  /** Inserción pública desde la invitación */
  async submitRsvp(r: Rsvp): Promise<void> {
    const { error } = await this.db.from('rsvps').insert(r);
    if (error) throw error;
  }
  async listRsvps(eventId: string): Promise<Rsvp[]> {
    const { data, error } = await this.db.from('rsvps').select('*').eq('event_id', eventId).order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as Rsvp[];
  }
  async deleteRsvp(id: string) {
    const { error } = await this.db.from('rsvps').delete().eq('id', id);
    if (error) throw error;
  }

  // ---------------- TEMPLATE SHARES (códigos) ----------------
  async createShare(s: TemplateShare): Promise<TemplateShare> {
    const payload = { ...s, owner_id: this.session()?.user.id };
    const { data, error } = await this.db.from('template_shares').insert(payload).select().single();
    if (error) throw error;
    return data as TemplateShare;
  }
  async listShares(): Promise<TemplateShare[]> {
    const { data, error } = await this.db.from('template_shares').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as TemplateShare[];
  }
  async deleteShare(id: string) {
    const { error } = await this.db.from('template_shares').delete().eq('id', id);
    if (error) throw error;
  }
  /** Validación pública por código (RPC segura). Devuelve null si inválido/expirado. */
  async resolveShare(code: string): Promise<{ preset_ids: string[]; expires_at: string; label?: string } | null> {
    const { data, error } = await this.db.rpc('get_template_share', { p_code: code });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;
    const ids = Array.isArray(row.preset_ids) ? row.preset_ids : JSON.parse(row.preset_ids || '[]');
    return { preset_ids: ids, expires_at: row.expires_at, label: row.label };
  }
}
