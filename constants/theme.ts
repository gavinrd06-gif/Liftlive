export const COLORS = {
  background: '#0C0B0A',
  surface: '#1A1917',
  elevated: '#242220',
  accent: '#D4622A',
  accentLight: '#E8845A',
  accentMuted: 'rgba(212, 98, 42, 0.15)',
  accentBorder: 'rgba(212, 98, 42, 0.30)',
  textPrimary: '#F5F1EC',
  textSecondary: '#8A8680',
  textMuted: '#5C5A57',
  border: '#2E2C29',
  borderLight: '#3A3835',
  success: '#4CAF7D',
  successMuted: 'rgba(76, 175, 125, 0.15)',
  error: '#E05454',
  errorMuted: 'rgba(224, 84, 84, 0.15)',
  warning: '#F0A500',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.6)',
} as const;

export const FONTS = {
  fraunces: 'Fraunces_400Regular',
  frauncesItalic: 'Fraunces_400Regular_Italic',
  frauncesBold: 'Fraunces_700Bold',
  figtree: 'Figtree_400Regular',
  figtreeMedium: 'Figtree_500Medium',
  figtreeSemiBold: 'Figtree_600SemiBold',
  figtreeBold: 'Figtree_700Bold',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;
