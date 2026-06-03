import { ThemePreset } from './models';

// ============================================
// 30 PRESETS DE PLANTILLAS
// Paleta base: beige / blanco / negro suave, con acentos pastel.
// Fuentes "curvas" (script) + serif elegante + sans para cuerpo.
// 10 bodas · 10 cumpleaños · 10 otros eventos
// ============================================

// Imágenes hero por categoría (Unsplash, parametrizadas)
const IMG = {
  boda: [
    'https://images.unsplash.com/photo-1519741497674-611481863552?w=1920&q=80',
    'https://images.unsplash.com/photo-1525258946800-98cfd641d0de?w=1920&q=80',
    'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=1920&q=80',
    'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=1920&q=80',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1920&q=80',
    'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=1920&q=80',
    'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=1920&q=80',
    'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=1920&q=80',
    'https://images.unsplash.com/photo-1522413452208-996ff3f3e740?w=1920&q=80',
    'https://images.unsplash.com/photo-1460978812857-470ed1c77af0?w=1920&q=80',
  ],
  cumple: [
    'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=1920&q=80',
    'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=1920&q=80',
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=1920&q=80',
    'https://images.unsplash.com/photo-1543059080-f9b1272213d5?w=1920&q=80',
    'https://images.unsplash.com/photo-1558636508-e0db3814bd1d?w=1920&q=80',
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1920&q=80',
    'https://images.unsplash.com/photo-1607344645866-009c320b63e0?w=1920&q=80',
    'https://images.unsplash.com/photo-1530219572577-c2f0c8c0a3a4?w=1920&q=80',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1920&q=80',
    'https://images.unsplash.com/photo-1533294455009-a77b7557d2d1?w=1920&q=80',
  ],
  otros: [
    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1920&q=80',
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1920&q=80',
    'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1920&q=80',
    'https://images.unsplash.com/photo-1530023367847-a683933f4172?w=1920&q=80',
    'https://images.unsplash.com/photo-1464047736614-af63643285bf?w=1920&q=80',
    'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=1920&q=80',
    'https://images.unsplash.com/photo-1481349518771-20055b2a7b24?w=1920&q=80',
    'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?w=1920&q=80',
    'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=1920&q=80',
    'https://images.unsplash.com/photo-1478146896981-b80fe463b330?w=1920&q=80',
  ],
};

// Cuerpo de fuentes disponible (deben estar cargadas en index.html)
const F = {
  display: ['Great Vibes', 'Dancing Script', 'Parisienne', 'Sacramento', 'Allura',
            'Pinyon Script', 'Tangerine', 'Yellowtail', 'Cookie', 'Marck Script'],
  heading: ['Cormorant Garamond', 'Playfair Display', 'Marcellus', 'Lora', 'EB Garamond'],
  body: ['Montserrat', 'Poppins', 'Nunito Sans', 'Karla'],
};

function theme(
  primary: string, accent: string, bg = '#f7f2ea', surface = '#ffffff',
  text = '#2b2521', muted = '#8a7e72', overlay = 'rgba(30,24,20,0.35)'
) {
  return { bg, surface, primary, accent, text, muted, heroOverlay: overlay };
}

function fonts(d: number, h: number, b: number): { display: string; heading: string; body: string } {
  return { display: F.display[d], heading: F.heading[h], body: F.body[b] };
}

export const PRESETS: ThemePreset[] = [
  // ============ BODAS (10) ============
  {
    id: 'boda-marfil', category: 'boda', name: 'Marfil Clásico',
    description: 'Elegancia atemporal en marfil y dorado suave.',
    colors: theme('#c9a962', '#d8c4a0', '#f8f3ea', '#ffffff'),
    fonts: fonts(0, 0, 0), layout: 'classic', heroImage: IMG.boda[0],
    sampleTitle: 'Luis & Alejandra', sampleSubtitle: 'Nos casamos',
  },
  {
    id: 'boda-rosa-polvo', category: 'boda', name: 'Rosa Polvo',
    description: 'Romántico en tonos rosa empolvado y blanco.',
    colors: theme('#c2a0a0', '#e8cfcf', '#faf4f2', '#ffffff'),
    fonts: fonts(1, 1, 1), layout: 'botanical', heroImage: IMG.boda[1],
    sampleTitle: 'María & Diego', sampleSubtitle: 'Unimos nuestras vidas',
  },
  {
    id: 'boda-salvia', category: 'boda', name: 'Verde Salvia',
    description: 'Botánico sereno en verde salvia y crema.',
    colors: theme('#9aaa86', '#c4d0b2', '#f4f5ee', '#ffffff'),
    fonts: fonts(2, 2, 0), layout: 'split', heroImage: IMG.boda[2],
    sampleTitle: 'Sofía & Andrés', sampleSubtitle: 'Juntos para siempre',
  },
  {
    id: 'boda-lavanda', category: 'boda', name: 'Lavanda Suave',
    description: 'Delicado en lavanda y lino.',
    colors: theme('#a99ac0', '#d2c7e0', '#f6f3f8', '#ffffff'),
    fonts: fonts(3, 0, 2), layout: 'monogram', heroImage: IMG.boda[3],
    sampleTitle: 'Camila & Pablo', sampleSubtitle: 'Sí, acepto',
  },
  {
    id: 'boda-terracota', category: 'boda', name: 'Terracota Toscana',
    description: 'Cálido y mediterráneo en terracota y arena.',
    colors: theme('#c08552', '#e0b894', '#f8f1e8', '#fffaf3'),
    fonts: fonts(4, 3, 1), layout: 'editorial', heroImage: IMG.boda[4],
    sampleTitle: 'Valentina & Mateo', sampleSubtitle: 'Nuestra historia',
  },
  {
    id: 'boda-champan', category: 'boda', name: 'Champán Glam',
    description: 'Sofisticado en champán y negro suave.',
    colors: theme('#c4ad7e', '#e6d8bd', '#f7f3ec', '#ffffff', '#221d18'),
    fonts: fonts(5, 1, 0), layout: 'minimal', heroImage: IMG.boda[5],
    sampleTitle: 'Isabella & Daniel', sampleSubtitle: 'Una noche para recordar',
  },
  {
    id: 'boda-blush', category: 'boda', name: 'Blush Floral',
    description: 'Floral romántico en rubor y blanco.',
    colors: theme('#d8a3a3', '#f0d4d4', '#fbf5f4', '#ffffff'),
    fonts: fonts(6, 0, 3), layout: 'botanical', heroImage: IMG.boda[6],
    sampleTitle: 'Lucía & Javier', sampleSubtitle: 'Con la bendición de Dios',
  },
  {
    id: 'boda-azul-polvo', category: 'boda', name: 'Azul Sereno',
    description: 'Fresco en azul empolvado y marfil.',
    colors: theme('#8fa9b3', '#c0d2d8', '#f3f6f7', '#ffffff'),
    fonts: fonts(7, 2, 1), layout: 'split', heroImage: IMG.boda[7],
    sampleTitle: 'Renata & Carlos', sampleSubtitle: 'Comienza una vida',
  },
  {
    id: 'boda-oro-negro', category: 'boda', name: 'Oro & Noir',
    description: 'Lujo minimalista en negro y oro.',
    colors: theme('#bfa15a', '#d8c08a', '#f5f2ea', '#fbf8f1', '#1c1814', '#9a8d7e', 'rgba(15,12,9,0.5)'),
    fonts: fonts(0, 1, 0), layout: 'editorial', heroImage: IMG.boda[8],
    sampleTitle: 'Fernanda & Luis', sampleSubtitle: 'Edición de gala',
  },
  {
    id: 'boda-marsala', category: 'boda', name: 'Marsala Vino',
    description: 'Profundo y elegante en vino marsala y beige.',
    colors: theme('#a05a5a', '#d0a3a3', '#f7f1ee', '#ffffff'),
    fonts: fonts(2, 3, 2), layout: 'monogram', heroImage: IMG.boda[9],
    sampleTitle: 'Gabriela & Roberto', sampleSubtitle: 'Brindemos por el amor',
  },

  // ============ CUMPLEAÑOS (10) ============
  {
    id: 'cumple-confeti', category: 'cumpleanos', name: 'Confeti Pastel',
    description: 'Festivo y alegre con confeti en tonos pastel.',
    colors: theme('#e8a3b8', '#f6cfa3', '#fbf6f1', '#ffffff'),
    fonts: fonts(1, 1, 1), layout: 'festive', heroImage: IMG.cumple[0],
    sampleTitle: '¡Sofía cumple 7!', sampleSubtitle: 'Te invito a mi fiesta',
  },
  {
    id: 'cumple-globos', category: 'cumpleanos', name: 'Globos Durazno',
    description: 'Tierno en durazno y crema para los más pequeños.',
    colors: theme('#f0b48f', '#f8d6bd', '#fdf6ef', '#ffffff'),
    fonts: fonts(8, 0, 2), layout: 'festive', heroImage: IMG.cumple[1],
    sampleTitle: 'Mateo cumple 1', sampleSubtitle: 'Mi primer añito',
  },
  {
    id: 'cumple-dorado', category: 'cumpleanos', name: 'Dorado Celebración',
    description: 'Elegante para adultos en dorado y negro suave.',
    colors: theme('#c9a962', '#e2cd9c', '#f7f3ec', '#ffffff', '#221d18'),
    fonts: fonts(0, 1, 0), layout: 'modern', heroImage: IMG.cumple[2],
    sampleTitle: 'Carlos · 40 años', sampleSubtitle: 'Celebremos juntos',
  },
  {
    id: 'cumple-menta', category: 'cumpleanos', name: 'Menta Fresca',
    description: 'Fresco y juvenil en verde menta.',
    colors: theme('#86bfa6', '#bfe0d0', '#f1f8f4', '#ffffff'),
    fonts: fonts(2, 2, 1), layout: 'festive', heroImage: IMG.cumple[3],
    sampleTitle: 'Valeria cumple 10', sampleSubtitle: 'Ven a celebrar',
  },
  {
    id: 'cumple-lila', category: 'cumpleanos', name: 'Lila Encantada',
    description: 'Mágico en lila y lavanda para princesas.',
    colors: theme('#b89ac9', '#dccbe8', '#f7f3fa', '#ffffff'),
    fonts: fonts(3, 0, 3), layout: 'festive', heroImage: IMG.cumple[4],
    sampleTitle: 'Emma cumple 5', sampleSubtitle: 'Una fiesta encantada',
  },
  {
    id: 'cumple-quince', category: 'cumpleanos', name: 'Quinceañera Rosa',
    description: 'Especial para XV años en rosa y oro rosado.',
    colors: theme('#d99aa8', '#efc9d2', '#fbf4f6', '#ffffff'),
    fonts: fonts(6, 1, 1), layout: 'classic', heroImage: IMG.cumple[5],
    sampleTitle: 'Mis XV · Daniela', sampleSubtitle: 'Mis quince años',
  },
  {
    id: 'cumple-neon-suave', category: 'cumpleanos', name: 'Coral Vibrante',
    description: 'Divertido y moderno en coral y crema.',
    colors: theme('#e88f7a', '#f6c2b3', '#fbf4f1', '#ffffff'),
    fonts: fonts(7, 2, 0), layout: 'editorial', heroImage: IMG.cumple[6],
    sampleTitle: 'Andrés cumple 18', sampleSubtitle: 'Mayoría de edad',
  },
  {
    id: 'cumple-amarillo', category: 'cumpleanos', name: 'Sol Amarillo',
    description: 'Cálido y soleado en amarillo mantequilla.',
    colors: theme('#d9b35a', '#eed79a', '#fbf7ec', '#ffffff'),
    fonts: fonts(9, 3, 2), layout: 'festive', heroImage: IMG.cumple[7],
    sampleTitle: 'Lucas cumple 3', sampleSubtitle: 'Mi cumple soleado',
  },
  {
    id: 'cumple-celeste', category: 'cumpleanos', name: 'Celeste Nube',
    description: 'Suave en celeste y blanco para baby.',
    colors: theme('#8fb8d4', '#bfd8ea', '#f2f7fb', '#ffffff'),
    fonts: fonts(8, 0, 1), layout: 'modern', heroImage: IMG.cumple[8],
    sampleTitle: 'Santiago cumple 1', sampleSubtitle: 'Mi primer cumple',
  },
  {
    id: 'cumple-noir', category: 'cumpleanos', name: 'Noche Elegante',
    description: 'Sofisticado en negro y champán para adultos.',
    colors: theme('#c4ad7e', '#e0cda3', '#f5f2ec', '#fbf8f1', '#1c1814', '#9a8d7e', 'rgba(15,12,9,0.5)'),
    fonts: fonts(4, 1, 0), layout: 'minimal', heroImage: IMG.cumple[9],
    sampleTitle: 'Mónica · 50', sampleSubtitle: 'Cena de celebración',
  },

  // ============ OTROS EVENTOS (10) ============
  {
    id: 'otros-bautizo', category: 'otros', name: 'Bautizo Cielo',
    description: 'Tierno y celestial para bautizos.',
    colors: theme('#9ab8c9', '#c9dde6', '#f3f7f9', '#ffffff'),
    fonts: fonts(3, 1, 1), layout: 'classic', heroImage: IMG.otros[0],
    sampleTitle: 'Bautizo de Emma', sampleSubtitle: 'Un nuevo hijo de Dios',
  },
  {
    id: 'otros-comunion', category: 'otros', name: 'Primera Comunión',
    description: 'Sereno en blanco y dorado para comuniones.',
    colors: theme('#c9b07e', '#e4d4ad', '#f9f5ec', '#ffffff'),
    fonts: fonts(0, 0, 2), layout: 'monogram', heroImage: IMG.otros[1],
    sampleTitle: 'Mi Primera Comunión', sampleSubtitle: 'Sofía Mariana',
  },
  {
    id: 'otros-corporativo', category: 'otros', name: 'Corporativo Sobrio',
    description: 'Profesional y limpio para eventos de empresa.',
    colors: theme('#7e8a96', '#b8c2cc', '#f4f5f6', '#ffffff', '#23282d'),
    fonts: fonts(0, 2, 0), layout: 'minimal', heroImage: IMG.otros[2],
    sampleTitle: 'Gala Anual 2026', sampleSubtitle: 'Grupo Corporativo GT',
  },
  {
    id: 'otros-graduacion', category: 'otros', name: 'Graduación Honor',
    description: 'Distinguido en azul marino y dorado.',
    colors: theme('#b59a5e', '#dcc794', '#f6f3ec', '#ffffff', '#1f2433'),
    fonts: fonts(1, 1, 0), layout: 'modern', heroImage: IMG.otros[3],
    sampleTitle: 'Graduación · Andrea', sampleSubtitle: 'Promoción 2026',
  },
  {
    id: 'otros-aniversario', category: 'otros', name: 'Aniversario Bodas de Oro',
    description: 'Conmemorativo y cálido en dorado.',
    colors: theme('#c9a962', '#e2cd9c', '#f8f3ea', '#ffffff'),
    fonts: fonts(2, 3, 1), layout: 'classic', heroImage: IMG.otros[4],
    sampleTitle: '50 Años Juntos', sampleSubtitle: 'Rosa & Manuel',
  },
  {
    id: 'otros-babyshower', category: 'otros', name: 'Baby Shower Neutro',
    description: 'Suave y neutro en salvia y crema.',
    colors: theme('#a3b58f', '#cdd9bc', '#f5f7ef', '#ffffff'),
    fonts: fonts(8, 0, 3), layout: 'botanical', heroImage: IMG.otros[5],
    sampleTitle: 'Baby Shower', sampleSubtitle: 'Esperando a Mateo',
  },
  {
    id: 'otros-despedida', category: 'otros', name: 'Despedida Soltera',
    description: 'Divertido y chic en rosa y dorado.',
    colors: theme('#d99ab0', '#f0c9d6', '#fbf4f7', '#ffffff'),
    fonts: fonts(7, 1, 1), layout: 'festive', heroImage: IMG.otros[6],
    sampleTitle: 'Bride to Be', sampleSubtitle: 'Despedida de Daniela',
  },
  {
    id: 'otros-inauguracion', category: 'otros', name: 'Inauguración',
    description: 'Moderno y minimalista para aperturas.',
    colors: theme('#a08a6a', '#cdbb9c', '#f6f3ed', '#ffffff'),
    fonts: fonts(0, 2, 0), layout: 'minimal', heroImage: IMG.otros[7],
    sampleTitle: 'Gran Apertura', sampleSubtitle: 'Te esperamos',
  },
  {
    id: 'otros-cena', category: 'otros', name: 'Cena de Gala',
    description: 'Elegante para cenas y galas en negro y oro.',
    colors: theme('#c4ad7e', '#e0cda3', '#f5f2ec', '#fbf8f1', '#1c1814', '#9a8d7e', 'rgba(15,12,9,0.5)'),
    fonts: fonts(5, 1, 0), layout: 'editorial', heroImage: IMG.otros[8],
    sampleTitle: 'Cena de Gala', sampleSubtitle: 'Una noche especial',
  },
  {
    id: 'otros-festival', category: 'otros', name: 'Festival Boho',
    description: 'Bohemio y cálido para eventos al aire libre.',
    colors: theme('#c08552', '#e0b894', '#f8f1e8', '#fffaf3'),
    fonts: fonts(9, 3, 2), layout: 'festive', heroImage: IMG.otros[9],
    sampleTitle: 'Festival de Verano', sampleSubtitle: 'Música & Color',
  },
];

export function getPreset(id: string): ThemePreset | undefined {
  return PRESETS.find(p => p.id === id);
}

export function presetsByCategory(cat: ThemePreset['category']): ThemePreset[] {
  return PRESETS.filter(p => p.category === cat);
}
