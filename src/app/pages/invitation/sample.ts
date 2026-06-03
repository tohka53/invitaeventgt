import { EventData, ThemePreset } from '../../core/models';

/** Genera datos de muestra a partir de un preset (modo vista previa) */
export function sampleEvent(preset: ThemePreset): EventData {
  const inDays = (d: number) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + d);
    dt.setHours(18, 0, 0, 0);
    return dt.toISOString();
  };

  const base: EventData = {
    slug: preset.id,
    presetId: preset.id,
    category: preset.category,
    title: preset.sampleTitle,
    subtitle: preset.sampleSubtitle,
    eventDate: inDays(95),
    rsvpDeadline: '15 días antes del evento',
    heroImage: preset.heroImage,
    message: 'Con mucha alegría queremos compartir contigo este día tan especial. Tu presencia hará este momento aún más memorable.',
    venueName: 'Salón Los Jardines',
    venueAddress: 'Km 14.5 Carretera a El Salvador',
    venueCity: 'Ciudad de Guatemala',
    mapUrl: 'https://maps.google.com/?q=Ciudad+de+Guatemala',
    mapEmbed: 'https://www.google.com/maps?q=Ciudad%20de%20Guatemala&output=embed',
    gallery: [
      { src: preset.heroImage },
      { src: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&q=80' },
      { src: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800&q=80' },
      { src: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=800&q=80' },
      { src: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80' },
      { src: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80' },
    ],
    social: { instagram: 'https://instagram.com', whatsapp: '50212345678' },
    hashtag: preset.sampleTitle.replace(/[^a-zA-Z0-9]/g, ''),
    showGallery: true,
    showMap: true,
    showRsvp: true,
    showCountdown: true,
    showGifts: false,
    status: 'active',
  };

  if (preset.category === 'boda') {
    base.hosts = 'Con la bendición de nuestros padres';
    base.itinerary = [
      { time: '16:00', title: 'Ceremonia', icon: 'ceremonia' },
      { time: '17:30', title: 'Cóctel', icon: 'coctel' },
      { time: '19:00', title: 'Recepción', icon: 'recepcion' },
      { time: '00:00', title: 'Cierre', icon: 'fin' },
    ];
    base.dressCode = 'Formal / Etiqueta';
    base.showGifts = true;
    base.gifts = [
      { type: 'Sobre', detail: 'Tu presencia es nuestro mejor regalo. Si deseas, habrá un buzón de sobres.' },
    ];
  } else if (preset.category === 'cumpleanos') {
    base.hosts = 'Te esperamos para celebrar';
    base.itinerary = [
      { time: '15:00', title: 'Bienvenida', icon: 'coctel' },
      { time: '16:00', title: 'Pastel', icon: 'comida' },
      { time: '17:00', title: '¡A bailar!', icon: 'fiesta' },
    ];
    base.dressCode = 'Casual';
  } else {
    base.hosts = 'Acompáñanos en este momento especial';
    base.itinerary = [
      { time: '10:00', title: 'Bienvenida', icon: 'coctel' },
      { time: '11:00', title: 'Programa', icon: 'ceremonia' },
      { time: '12:30', title: 'Almuerzo', icon: 'comida' },
    ];
    base.dressCode = 'Formal';
  }

  return base;
}
