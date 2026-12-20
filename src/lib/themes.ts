import type { ThemeId } from '../types';

export interface ThemeSpec {
  id: ThemeId;
  name: string;
  subtitle: string;
  badge: string;
  primary: string;
  primaryHover: string;
  accent: string;
  gold: string;
  envelopeBg: string;
  envelopeFlap: string;
  envelopeBorder: string;
  waxBg: string;
  surfaceTint: string;
  confettiColors: string[];
}

export const THEMES: Record<ThemeId, ThemeSpec> = {
  festivo: {
    id: 'festivo',
    name: 'Clásico Festivo',
    subtitle: 'Pino, lacre carmesí y oro cálido',
    badge: 'Navidad & Fin de Año',
    primary: '#143D32',
    primaryHover: '#0F2F26',
    accent: '#C83E3B',
    gold: '#D49A3A',
    envelopeBg: '#17463A',
    envelopeFlap: '#1E5748',
    envelopeBorder: '#D49A3A',
    waxBg: '#B9312E',
    surfaceTint: '#E9F2EE',
    confettiColors: ['#C83E3B', '#143D32', '#D49A3A', '#F3D078', '#2E7D63'],
  },
  fiesta: {
    id: 'fiesta',
    name: 'Fiesta & Celebración',
    subtitle: 'Índigo vibrante, coral y sol',
    badge: 'Amigos & Oficina',
    primary: '#232C5C',
    primaryHover: '#1A2147',
    accent: '#E05A47',
    gold: '#F0AE3A',
    envelopeBg: '#27326B',
    envelopeFlap: '#334085',
    envelopeBorder: '#F0AE3A',
    waxBg: '#D94B38',
    surfaceTint: '#EEF0FA',
    confettiColors: ['#E05A47', '#232C5C', '#F0AE3A', '#47B5A0', '#F48FB1'],
  },
  elegante: {
    id: 'elegante',
    name: 'Elegante Nocturno',
    subtitle: 'Obsidiana profunda y champán',
    badge: 'Cenas & Gala',
    primary: '#1B1E23',
    primaryHover: '#111317',
    accent: '#C49A45',
    gold: '#E3C376',
    envelopeBg: '#22262C',
    envelopeFlap: '#2D323A',
    envelopeBorder: '#C49A45',
    waxBg: '#B28632',
    surfaceTint: '#F4F1EA',
    confettiColors: ['#C49A45', '#E3C376', '#1B1E23', '#9EA6B2', '#F7E7B7'],
  },
  primavera: {
    id: 'primavera',
    name: 'Botánico & Calma',
    subtitle: 'Salvia fresca y terracota artesanal',
    badge: 'Cualquier época',
    primary: '#325949',
    primaryHover: '#264538',
    accent: '#C96A4B',
    gold: '#D8A24A',
    envelopeBg: '#3A6654',
    envelopeFlap: '#477A65',
    envelopeBorder: '#E2BA78',
    waxBg: '#BA5A3B',
    surfaceTint: '#EFF4F0',
    confettiColors: ['#C96A4B', '#325949', '#D8A24A', '#88B39D', '#E8A87C'],
  },
};

export const CURRENCIES = [
  { code: 'Bs', label: 'Bs (Bolivianos)' },
  { code: '$', label: '$ (Dólares / Pesos)' },
  { code: 'MXN', label: 'MXN (Pesos Mex.)' },
  { code: 'COP', label: 'COP (Pesos Col.)' },
  { code: 'ARS', label: 'ARS (Pesos Arg.)' },
  { code: 'CLP', label: 'CLP (Pesos Chi.)' },
  { code: 'S/', label: 'S/ (Soles)' },
  { code: '€', label: '€ (Euros)' },
];
