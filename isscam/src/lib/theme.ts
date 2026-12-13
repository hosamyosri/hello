import type { Verdict } from './analyzer';

export const colors = {
  bg: '#F4F6FB',
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  textFaint: '#94A3B8',
  border: '#E2E8F0',
  primary: '#5B3DF5',
  primaryDark: '#3A22C9',
  primarySoft: '#EEEBFF',
  navy: '#0B1033',
  navy2: '#1B1460',
  safe: '#10B981',
  safeSoft: '#E7F8F1',
  warn: '#F59E0B',
  warnSoft: '#FFF5E1',
  danger: '#EF4444',
  dangerSoft: '#FDECEC',
  white: '#FFFFFF',
};

export const gradients = {
  hero: ['#0B1033', '#2A1A8A', '#5B3DF5'] as const,
  primary: ['#6D4DFF', '#4527E6'] as const,
  safe: ['#34D399', '#059669'] as const,
  suspicious: ['#FBBF24', '#F97316'] as const,
  dangerous: ['#F87171', '#DC2626'] as const,
};

export const verdictTheme: Record<Verdict, { color: string; soft: string; gradient: readonly [string, string]; icon: 'shield-checkmark' | 'warning' | 'alert-circle' }> = {
  safe: { color: colors.safe, soft: colors.safeSoft, gradient: gradients.safe, icon: 'shield-checkmark' },
  suspicious: { color: colors.warn, soft: colors.warnSoft, gradient: gradients.suspicious, icon: 'warning' },
  dangerous: { color: colors.danger, soft: colors.dangerSoft, gradient: gradients.dangerous, icon: 'alert-circle' },
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };

export const shadow = {
  shadowColor: '#1E1B4B',
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 4,
};
