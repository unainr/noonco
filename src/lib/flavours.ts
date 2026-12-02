export type FlavourKey = 'peach' | 'guava';

export const COLORS = {
  stage: '#ffffff',
  surfaceAlt: '#f4f5f2',
  ink: '#13161a',
  muted: '#555c66',
  hairline: '#e0e3de',
  coral: '#e04124',
  emerald: '#0d624d',
} as const;

export const ASSETS = {
  drinkPhoto: '/src/assets/images/white_studio_soda_card_1796180851869.jpg',
  botanicalsPhoto: '/src/assets/images/white_studio_botanicals_1796180852200.jpg',
} as const;

export interface ObjectCrop {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Normalised rectangles with x and y from top-left on the 2048x2048 botanical sprite sheet */
export const OBJECT_CROPS: readonly ObjectCrop[] = [
  { x: 0.06, y: 0.08, w: 0.38, h: 0.38 }, // 0: Blood orange / citrus wheel slice
  { x: 0.56, y: 0.08, w: 0.38, h: 0.38 }, // 1: Curved fresh lime wedge
  { x: 0.08, y: 0.56, w: 0.34, h: 0.34 }, // 2: Faceted crystal ice cube
  { x: 0.54, y: 0.56, w: 0.40, h: 0.34 }, // 3: Fresh mint leaves
];

export interface FlavourConfig {
  key: FlavourKey;
  word: string;
  displayName: string;
  subtitle: string;
  notes: string;
  heroBg: string;
  wordColor: string;
  heroCopyColor: string;
  badgeFill: string;
  badgeText: string;
  navColor: string;
  logoColor: string;
  pillBg: string;
  pillText: string;
  accentColor: string;
  copyLine1: string;
  copyLine2: string;
  canBodyColor: string;
  canStripeColor: string;
  canLabelInk: string;
  canEmissive: string;
}

export const FLAVOURS: Record<FlavourKey, FlavourConfig> = {
  peach: {
    key: 'peach',
    word: 'PEACH',
    displayName: 'White Peach',
    subtitle: 'WHITE PEACH & GINGER',
    notes: 'Ripe orchard peach, cold-pressed ginger root, crisp mineral fizz.',
    heroBg: '#ffffff',
    wordColor: '#e04124',
    heroCopyColor: '#13161a',
    badgeFill: '#13161a',
    badgeText: '#ffffff',
    navColor: '#555c66',
    logoColor: '#13161a',
    pillBg: '#13161a',
    pillText: '#ffffff',
    accentColor: '#e04124',
    copyLine1: 'Cold-pressed orchard peach & warm ginger root. Canned ice-cold',
    copyLine2: 'with fine mineral fizz and zero refined sugar.',
    canBodyColor: '#e44b2c',
    canStripeColor: '#b3280d',
    canLabelInk: '#fff9f2',
    canEmissive: '#3b0b02',
  },
  guava: {
    key: 'guava',
    word: 'GUAVA',
    displayName: 'Pink Guava',
    subtitle: 'PINK GUAVA & LIME',
    notes: 'Tropical pink guava puree, bright key lime zest, crisp green finish.',
    heroBg: '#f1f6f4',
    wordColor: '#0d624d',
    heroCopyColor: '#13161a',
    badgeFill: '#0d624d',
    badgeText: '#ffffff',
    navColor: '#3f544c',
    logoColor: '#13161a',
    pillBg: '#0d624d',
    pillText: '#ffffff',
    accentColor: '#0d624d',
    copyLine1: 'Bright pink guava & crushed key lime leaf. Small-batch botanical',
    copyLine2: 'sparkling tonic built for crisp daylight refreshment.',
    canBodyColor: '#14755b',
    canStripeColor: '#0a4837',
    canLabelInk: '#f5faf7',
    canEmissive: '#042119',
  },
};

export function getOppositeFlavour(key: FlavourKey): FlavourKey {
  return key === 'peach' ? 'guava' : 'peach';
}
