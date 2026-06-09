/**
 * Componentes base del design system compartido. Los dominios los reutilizan
 * para mantener consistencia visual sin reinventar layout.
 */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, radius, spacing, typography, typeColors } from './tokens';

/** Contenedor de pantalla con fondo y padding estándar del tema. */
export function Screen({
  children,
  style,
  padded = false,
}: {
  children: ReactNode;
  style?: ViewStyle;
  padded?: boolean;
}) {
  return (
    <View
      style={[styles.screen, padded && { padding: spacing.lg }, style]}
    >
      {children}
    </View>
  );
}

/** Chip/badge, coloreado por tipo de Pokémon si se indica `type`. */
export function Chip({ label, type }: { label: string; type?: string }) {
  const bg = type ? typeColors[type] ?? colors.surfaceAlt : colors.surfaceAlt;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

/** Estado vacío centrado (lista sin elementos, etc.). */
export function EmptyState({
  emoji = '✨',
  title,
  subtitle,
}: {
  emoji?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  chipText: {
    ...typography.caption,
    color: '#fff',
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { ...typography.heading, color: colors.text, textAlign: 'center' },
  emptySubtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
