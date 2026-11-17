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
  black: '#0B1220',
  white: '#FFFFFF',
  gray50: '#F8FAFC',
  gray100: '#F1F4F9',
  gray200: '#E4E9F2',
  gray300: '#CBD3E1',
  gray400: '#94A0B8',
  gray500: '#64748B',
  gray600: '#475569',
  gray700: '#334155',
  gray800: '#1E293B',
  gray900: '#0F172A',

  // Sémantique
  ink: '#0F172A',
  inkSoft: '#475569',
  inkMuted: '#8A97AD',
  canvas: '#F5F7FB',
  card: '#FFFFFF',
  hairline: '#E7EBF3',

  // Accent (indigo)
  accent: '#2F4BD8',
  accentSoft: '#EEF1FE',
  accentDark: '#22379F',

  // Indicateurs
  positive: '#12805C',
  positiveSoft: '#E6F6F0',
  caution: '#B4690E',
  cautionSoft: '#FDF3E3',
  negative: '#C2334D',
  negativeSoft: '#FDEDEF',

  // Surfaces sombres
  dark: '#0B1220',
  darkSoft: '#18233A',

  // Compatibilité écrans historiques
  border: '#E7EBF3',
  surface: '#F8FAFC',
  danger: '#C2334D',
  warning: '#B4690E',
  success: '#12805C',
  blue: '#2F4BD8',
  blueDark: '#22379F',
  blueLight: '#EEF1FE',
  blueMid: '#3B5BE0',
  headerBg: '#7B1D1D',
  headerBlue: '#22379F',
};

export const Typography = {
  display: 28,
  title: 22,
  xs: 11,
  sm: 13,
  base: 15,
  lg: 17,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
};

/** Graisses autorisées : deux niveaux suffisent pour hiérarchiser. */
export const Weight = {
  regular: '500' as const,
  strong: '700' as const,
  heavy: '800' as const,
};

/** Interlignes associés aux tailles de texte. */
export const Leading = {
  display: 34,
  title: 28,
  base: 21,
  sm: 18,
  xs: 15,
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
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  raised: {
    shadowColor: '#2F4BD8',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};
