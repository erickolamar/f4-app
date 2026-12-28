import { Jyo } from '../jyo/tokens';
/**
 * Jetons de design F4.
 *
 * Une seule source de vérité pour les couleurs, les espacements et la typographie.
 * Les anciennes clés (gray100…gray900, blue, danger…) sont conservées pour ne pas
 * casser les écrans historiques ; les nouvelles clés sémantiques sont préférées
 * dans le code récent.
 */
export const Colors = {
  // Neutres
  black: Jyo.ink,
  white: '#FFFFFF',
  gray50: Jyo.canvas,
  gray100: Jyo.card,
  gray200: '#263b4c',
  gray300: '#3e5364',
  gray400: '#96a7b8',
  gray500: Jyo.muted,
  gray600: Jyo.soft,
  gray700: Jyo.soft,
  gray800: Jyo.ink,
  gray900: Jyo.ink,

  // Sémantique
  ink: Jyo.ink,
  inkSoft: Jyo.soft,
  inkMuted: Jyo.muted,
  canvas: Jyo.canvas,
  card: Jyo.card,
  hairline: Jyo.line,

  // Accent (indigo)
  accent: Jyo.gold,
  accentSoft: Jyo.goldSoft,
  accentDark: Jyo.goldBright,

  // Indicateurs
  positive: Jyo.gold,
  positiveSoft: Jyo.goldSoft,
  caution: Jyo.gold,
  cautionSoft: Jyo.goldSoft,
  negative: '#ff929e',
  negativeSoft: '#3b202c',

  // Surfaces sombres
  dark: Jyo.canvas,
  darkSoft: Jyo.raised,

  // Compatibilité écrans historiques
  border: Jyo.line,
  surface: Jyo.card,
  danger: '#ff929e',
  warning: Jyo.gold,
  success: Jyo.gold,
  blue: Jyo.gold,
  blueDark: Jyo.goldBright,
  blueLight: Jyo.goldSoft,
  blueMid: Jyo.gold,
  headerBg: Jyo.header,
  headerBlue: Jyo.header,
};

export const Typography = {
  display: 28,
  title: 24,
  xs: 12,
  sm: 14,
  base: 16,
  lg: 17,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
};

/** Graisses autorisées : deux niveaux suffisent pour hiérarchiser. */
export const Weight = {
  regular: '400' as const,
  strong: '500' as const,
  heavy: '600' as const,
};

/** Interlignes associés aux tailles de texte. */
export const Leading = {
  display: 34,
  title: 28,
  base: 24,
  sm: 20,
  xs: 18,
};

// Échelle d'espacement en points (multiple de 4).
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

/** Ombres discrètes : contour fin + élévation légère (spec UX : aucune ombre forte). */
export const Shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  raised: {
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};
