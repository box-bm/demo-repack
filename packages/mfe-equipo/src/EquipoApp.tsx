/**
 * Raíz del dominio EQUIPO. Muestra y gestiona "mi equipo".
 *
 * Comunicación entre dominios en acción:
 *  - Lee el `team` store transversal de @demo/commons (lo que el usuario marcó
 *    en Catálogo aparece aquí al instante, y se persiste localmente).
 *  - "Explorar catálogo" NO navega directamente al otro dominio: emite
 *    `domain:navigate` y el shell (host) cambia de pestaña. Desacople total.
 */
import { useMemo } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { emit, useTeamStore, type PokemonListItem } from '@demo/commons';
import {
  EmptyState,
  Screen,
  colors,
  radius,
  spacing,
  typography,
} from '@demo/ui';

export default function EquipoApp() {
  // Seleccionamos el MAPA (referencia estable) y derivamos el array con useMemo.
  // Devolver `Object.values(...)` directamente desde el selector crearía un array
  // nuevo en cada render y rompería useSyncExternalStore (bucle infinito).
  const teamMap = useTeamStore((s) => s.team);
  const sorted = useMemo(
    () => Object.values(teamMap).sort((a, b) => a.id - b.id),
    [teamMap],
  );

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.title}>Mi equipo</Text>
          <Text style={styles.subtitle}>
            {sorted.length} Pokémon · guardado en este dispositivo
          </Text>
        </View>

        {sorted.length === 0 ? (
          <EmptyState
            emoji="🎒"
            title="Tu equipo está vacío"
            subtitle="Ve al Catálogo y toca la estrella para añadir Pokémon."
          />
        ) : (
          <FlatList
            data={sorted}
            keyExtractor={(it) => String(it.id)}
            numColumns={3}
            columnWrapperStyle={styles.column}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => <TeamMember item={item} />}
          />
        )}

        <Pressable
          style={styles.cta}
          onPress={() => emit('domain:navigate', { tab: 'Catalogo' })}
        >
          <Text style={styles.ctaText}>＋ Explorar catálogo</Text>
        </Pressable>
      </SafeAreaView>
    </Screen>
  );
}

function TeamMember({ item }: { item: PokemonListItem }) {
  const toggle = useTeamStore((s) => s.toggle);
  return (
    <View style={styles.member}>
      <Pressable style={styles.remove} hitSlop={8} onPress={() => toggle(item)}>
        <Text style={styles.removeText}>✕</Text>
      </Pressable>
      <Image source={{ uri: item.artworkUrl }} style={styles.artwork} />
      <Text style={styles.name}>{item.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { padding: spacing.lg, gap: spacing.xs },
  title: { ...typography.title, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textMuted },
  list: { paddingHorizontal: spacing.sm, paddingBottom: spacing.xl },
  column: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  member: {
    flex: 1 / 3,
    margin: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  remove: { position: 'absolute', top: 4, right: 6, zIndex: 1 },
  removeText: { color: colors.textMuted, fontSize: 14 },
  artwork: { width: 80, height: 80 },
  name: {
    ...typography.caption,
    color: colors.text,
    textTransform: 'capitalize',
  },
  cta: {
    margin: spacing.lg,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.heading, color: '#fff' },
});
