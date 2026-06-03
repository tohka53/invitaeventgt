import { Injectable, signal } from '@angular/core';
import { Package } from './models';

export type Lang = 'es' | 'en';

// ============================================
// PAQUETES / COMBOS (precios de ejemplo, editables)
// ES => GTQ · EN => USD
// ============================================
export const PACKAGES: Package[] = [
  {
    id: 'esencial',
    nameKey: 'pkg.essential',
    priceUsd: 75,
    priceGtq: 400,
    featureKeys: ['feat.template', 'feat.countdown', 'feat.rsvp', 'feat.map', 'feat.mobile', 'feat.link1y'],
  },
  {
    id: 'premium',
    nameKey: 'pkg.premium',
    priceUsd: 105,
    priceGtq: 650,
    popular: true,
    featureKeys: ['feat.allEssential', 'feat.gallery', 'feat.music', 'feat.gifts', 'feat.customColors', 'feat.guestlist', 'feat.whatsapp'],
  },
  {
    id: 'deluxe',
    nameKey: 'pkg.deluxe',
    priceUsd: 145,
    priceGtq: 950,
    featureKeys: ['feat.allPremium', 'feat.customDomain', 'feat.crm', 'feat.qr', 'feat.unlimitedGuests', 'feat.priority'],
  },
];

type Dict = Record<string, string>;

const ES: Dict = {
  'nav.templates': 'Plantillas',
  'nav.pricing': 'Precios',
  'nav.includes': 'Qué incluye',
  'nav.contact': 'Contacto',
  'nav.admin': 'Ingresar',
  'hero.badge': 'Invitaciones digitales para todo tipo de evento',
  'hero.title': 'Invitaciones digitales que enamoran',
  'hero.subtitle': 'Bodas, cumpleaños, XV años, bautizos y más. Elegantes, interactivas y listas para compartir por WhatsApp.',
  'hero.cta1': 'Ver plantillas',
  'hero.cta2': 'Ver precios',
  'hero.stat1': 'Plantillas',
  'hero.stat2': 'Tipos de evento',
  'hero.stat3': 'Confirmaciones en línea',
  'includes.title': 'Todo lo que incluye tu invitación',
  'includes.subtitle': 'Cada invitación es una página web única, rápida y 100% responsiva.',
  'inc.countdown.t': 'Cuenta regresiva',
  'inc.countdown.d': 'Contador animado en tiempo real hasta el gran día.',
  'inc.rsvp.t': 'Confirmación (RSVP)',
  'inc.rsvp.d': 'Tus invitados confirman en línea y tú recibes todo en tu panel.',
  'inc.gallery.t': 'Galería de fotos',
  'inc.gallery.d': 'Comparte tus mejores momentos con lightbox elegante.',
  'inc.map.t': 'Mapa y ubicación',
  'inc.map.d': 'Mapa interactivo y botón para abrir en Google Maps.',
  'inc.music.t': 'Música de fondo',
  'inc.music.d': 'Una canción especial que acompaña la experiencia.',
  'inc.gifts.t': 'Mesa de regalos',
  'inc.gifts.d': 'Datos bancarios, sobres o lista de regalos.',
  'inc.itinerary.t': 'Itinerario',
  'inc.itinerary.d': 'Horarios de ceremonia, cóctel y recepción.',
  'inc.whatsapp.t': 'Compartir fácil',
  'inc.whatsapp.d': 'Link directo para enviar por WhatsApp y redes.',
  'templates.title': 'Plantillas para cada ocasión',
  'templates.subtitle': '30 estilos en colores pastel, listos para personalizar a tu evento.',
  'templates.weddings': 'Bodas',
  'templates.birthdays': 'Cumpleaños',
  'templates.others': 'Otros eventos',
  'templates.all': 'Todas',
  'templates.viewAll': 'Ver todas las plantillas',
  'templates.preview': 'Vista previa',
  'pricing.title': 'Paquetes y combos',
  'pricing.subtitle': 'Precios claros, sin sorpresas. Elige el que mejor se adapte a tu evento.',
  'pricing.popular': 'Más elegido',
  'pricing.cta': 'Lo quiero',
  'pricing.note': 'Precios en Quetzales (GTQ). Pago único por evento.',
  'pkg.essential': 'Esencial',
  'pkg.premium': 'Premium',
  'pkg.deluxe': 'Deluxe',
  'feat.template': 'Plantilla a elección',
  'feat.countdown': 'Cuenta regresiva',
  'feat.rsvp': 'Confirmación de asistencia',
  'feat.map': 'Mapa y ubicación',
  'feat.mobile': 'Diseño responsivo',
  'feat.link1y': 'Enlace activo 1 año',
  'feat.allEssential': 'Todo lo del plan Esencial',
  'feat.gallery': 'Galería de fotos',
  'feat.music': 'Música de fondo',
  'feat.gifts': 'Mesa de regalos',
  'feat.customColors': 'Colores personalizados',
  'feat.guestlist': 'Lista de invitados',
  'feat.whatsapp': 'Compartir por WhatsApp',
  'feat.allPremium': 'Todo lo del plan Premium',
  'feat.customDomain': 'Dominio personalizado',
  'feat.crm': 'Gestión de confirmaciones',
  'feat.qr': 'Código QR de acceso',
  'feat.unlimitedGuests': 'Invitados ilimitados',
  'feat.priority': 'Soporte prioritario',
  'feat.link2y': 'Enlace activo 2 años',
  'cta.title': '¿List@ para crear tu invitación?',
  'cta.subtitle': 'Escríbenos y diseñamos tu invitación digital en menos de 48 horas.',
  'cta.button': 'Escríbenos por WhatsApp',
  'footer.tagline': 'Invitaciones digitales elegantes para todo Guatemala y el mundo.',
  'footer.rights': 'Todos los derechos reservados.',
  'common.from': 'Desde',
  'common.backHome': 'Volver al inicio',
};

const EN: Dict = {
  'nav.templates': 'Templates',
  'nav.pricing': 'Pricing',
  'nav.includes': "What's included",
  'nav.contact': 'Contact',
  'nav.admin': 'Sign in',
  'hero.badge': 'Digital invitations for every kind of event',
  'hero.title': 'Digital invitations they will love',
  'hero.subtitle': 'Weddings, birthdays, sweet sixteens, christenings and more. Elegant, interactive and ready to share on WhatsApp.',
  'hero.cta1': 'Browse templates',
  'hero.cta2': 'See pricing',
  'hero.stat1': 'Templates',
  'hero.stat2': 'Event types',
  'hero.stat3': 'Online RSVPs',
  'includes.title': 'Everything your invitation includes',
  'includes.subtitle': 'Each invitation is a unique, fast and fully responsive web page.',
  'inc.countdown.t': 'Countdown',
  'inc.countdown.d': 'Real-time animated countdown to the big day.',
  'inc.rsvp.t': 'RSVP',
  'inc.rsvp.d': 'Guests confirm online and you get everything in your dashboard.',
  'inc.gallery.t': 'Photo gallery',
  'inc.gallery.d': 'Share your best moments with an elegant lightbox.',
  'inc.map.t': 'Map & location',
  'inc.map.d': 'Interactive map and a one-tap Google Maps button.',
  'inc.music.t': 'Background music',
  'inc.music.d': 'A special song to accompany the experience.',
  'inc.gifts.t': 'Gift registry',
  'inc.gifts.d': 'Bank details, envelopes or a gift list.',
  'inc.itinerary.t': 'Itinerary',
  'inc.itinerary.d': 'Schedule for ceremony, cocktail and reception.',
  'inc.whatsapp.t': 'Easy sharing',
  'inc.whatsapp.d': 'Direct link to share on WhatsApp and social media.',
  'templates.title': 'Templates for every occasion',
  'templates.subtitle': '30 pastel styles, ready to customize for your event.',
  'templates.weddings': 'Weddings',
  'templates.birthdays': 'Birthdays',
  'templates.others': 'Other events',
  'templates.all': 'All',
  'templates.viewAll': 'View all templates',
  'templates.preview': 'Preview',
  'pricing.title': 'Packages & combos',
  'pricing.subtitle': 'Clear pricing, no surprises. Pick the one that best fits your event.',
  'pricing.popular': 'Most popular',
  'pricing.cta': 'I want this',
  'pricing.note': 'Prices in US Dollars (USD). One-time payment per event.',
  'pkg.essential': 'Essential',
  'pkg.premium': 'Premium',
  'pkg.deluxe': 'Deluxe',
  'feat.template': 'Template of your choice',
  'feat.countdown': 'Countdown',
  'feat.rsvp': 'RSVP confirmation',
  'feat.map': 'Map & location',
  'feat.mobile': 'Responsive design',
  'feat.link1y': 'Link active for 1 year',
  'feat.allEssential': 'Everything in Essential',
  'feat.gallery': 'Photo gallery',
  'feat.music': 'Background music',
  'feat.gifts': 'Gift registry',
  'feat.customColors': 'Custom colors',
  'feat.guestlist': 'Guest list',
  'feat.whatsapp': 'Share via WhatsApp',
  'feat.allPremium': 'Everything in Premium',
  'feat.customDomain': 'Custom domain',
  'feat.crm': 'RSVP management',
  'feat.qr': 'QR access code',
  'feat.unlimitedGuests': 'Unlimited guests',
  'feat.priority': 'Priority support',
  'feat.link2y': 'Link active for 2 years',
  'cta.title': 'Ready to create your invitation?',
  'cta.subtitle': 'Message us and we design your digital invitation in under 48 hours.',
  'cta.button': 'Message us on WhatsApp',
  'footer.tagline': 'Elegant digital invitations for Guatemala and the world.',
  'footer.rights': 'All rights reserved.',
  'common.from': 'From',
  'common.backHome': 'Back to home',
};

const DICTS: Record<Lang, Dict> = { es: ES, en: EN };

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>('es');

  constructor() {
    const saved = (typeof localStorage !== 'undefined' && localStorage.getItem('lang')) as Lang | null;
    if (saved === 'es' || saved === 'en') this.lang.set(saved);
  }

  setLang(l: Lang) {
    this.lang.set(l);
    if (typeof localStorage !== 'undefined') localStorage.setItem('lang', l);
  }

  toggle() {
    this.setLang(this.lang() === 'es' ? 'en' : 'es');
  }

  t(key: string): string {
    return DICTS[this.lang()][key] ?? key;
  }

  get currency(): string {
    return this.lang() === 'es' ? 'Q' : '$';
  }

  price(p: { priceUsd: number; priceGtq: number }): string {
    return this.lang() === 'es' ? `Q${p.priceGtq}` : `$${p.priceUsd}`;
  }

  get packages() {
    return PACKAGES;
  }
}
