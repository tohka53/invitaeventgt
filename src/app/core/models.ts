// ============================================
// MODELOS DE DATOS - InvitaEventGT
// ============================================

export type EventCategory = 'boda' | 'cumpleanos' | 'otros';

/** Paleta de colores de un tema (pastel: beige / blanco / negro + acento) */
export interface ThemeColors {
  bg: string;          // fondo de página
  surface: string;     // tarjetas / secciones
  primary: string;     // color de acento principal
  accent: string;      // acento secundario / detalles
  text: string;        // texto principal (negro suave)
  muted: string;       // texto secundario
  heroOverlay: string; // overlay sobre el hero
}

export interface ThemeFonts {
  display: string; // fuente curva / script (títulos)
  heading: string; // serif elegante
  body: string;    // sans para texto
}

export type LayoutVariant =
  | 'classic'    // centrado, ornamental, serif, divisores florales
  | 'split'      // hero a dos columnas (imagen + texto)
  | 'minimal'    // limpio, alineado a la izquierda, líneas finas
  | 'festive'    // lúdico, formas redondeadas, confeti
  | 'editorial'  // tipografía gigante superpuesta, full-bleed
  | 'botanical'  // esquinas decorativas con hojas/flores SVG
  | 'monogram'   // medallón circular con iniciales, marco formal
  | 'modern';    // geométrico, barra de fecha vertical

/** Preset de plantilla reutilizable */
export interface ThemePreset {
  id: string;
  category: EventCategory;
  name: string;
  description: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  layout: LayoutVariant;
  heroImage: string;
  sampleTitle: string;
  sampleSubtitle: string;
}

export interface ItineraryItem {
  time: string;
  title: string;
  icon?: 'ceremonia' | 'coctel' | 'recepcion' | 'fin' | 'fiesta' | 'comida' | null;
}

export interface GalleryImage {
  src: string;
  alt?: string;
}

export interface GiftItem {
  type: string;   // 'banco' | 'sobre' | 'lista' | 'link'
  detail: string;
}

/** Datos concretos de un evento de un cliente (se guarda en Supabase) */
export interface EventData {
  id?: string;
  slug: string;
  presetId: string;
  category: EventCategory;
  title: string;
  subtitle: string;
  hosts?: string;
  message?: string;
  eventDate: string;       // ISO 'YYYY-MM-DDTHH:MM:SS'
  rsvpDeadline?: string;
  heroImage?: string;
  venueName?: string;
  venueAddress?: string;
  venueCity?: string;
  mapUrl?: string;
  mapEmbed?: string;
  itinerary?: ItineraryItem[];
  gallery?: GalleryImage[];
  music?: { url: string; title?: string; artist?: string } | null;
  social?: { instagram?: string; facebook?: string; whatsapp?: string };
  hashtag?: string;
  gifts?: GiftItem[];
  dressCode?: string;
  showGallery?: boolean;
  showMap?: boolean;
  showRsvp?: boolean;
  showCountdown?: boolean;
  showGifts?: boolean;
  status?: 'draft' | 'active' | 'archived';
  themeOverride?: Partial<ThemeColors> | null;
  clientName?: string;
  clientPhone?: string;
  packageId?: string;
  created_at?: string;
  owner_id?: string;
}

export interface Guest {
  id?: string;
  event_id: string;
  name: string;
  email?: string;
  phone?: string;
  invited_seats: number;
  group_name?: string;
  notes?: string;
  created_at?: string;
}

export interface Rsvp {
  id?: string;
  event_id: string;
  guest_id?: string | null;
  name: string;
  email?: string;
  phone?: string;
  attending: boolean;
  party_size: number;
  dietary?: string;
  message?: string;
  created_at?: string;
}

/** Código para compartir plantillas con un cliente (validez temporal) */
export interface TemplateShare {
  id?: string;
  owner_id?: string;
  code: string;
  label?: string;
  preset_ids: string[];
  created_at?: string;
  expires_at: string;
}

/** Paquete comercial mostrado en el landing */
export interface Package {
  id: string;
  nameKey: string;
  priceUsd: number;
  priceGtq: number;
  popular?: boolean;
  featureKeys: string[];
}
