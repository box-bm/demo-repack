/**
 * Design tokens compartidos: colores, espaciado y tipografía.
 * Que vivan en `shared` da consistencia visual entre microfrontends sin acoplar
 * cada MFE a una librería de UI pesada.
 */
export const colors = {
  background: '#0b1020',
  surface: '#161c2e',
  surfaceAlt: '#1f2740',
  primary: '#ef5350',
  accent: '#ffca28',
  text: '#f5f7fa',
  textMuted: '#9aa4bf',
  border: '#2a3350',
  success: '#66bb6a',
  error: '#ef5350',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 24, fontWeight: '800' as const },
  heading: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
} as const;

/** Color representativo por tipo de Pokémon (para chips/badges). */
export const typeColors: Record<string, string> = {
  normal: '#a8a77a',
  fire: '#ee8130',
  water: '#6390f0',
  electric: '#f7d02c',
  grass: '#7ac74c',
  ice: '#96d9d6',
  fighting: '#c22e28',
  poison: '#a33ea1',
  ground: '#e2bf65',
  flying: '#a98ff3',
  psychic: '#f95587',
  bug: '#a6b91a',
  rock: '#b6a136',
  ghost: '#735797',
  dragon: '#6f35fc',
  dark: '#705746',
  steel: '#b7b7ce',
  fairy: '#d685ad',
};
