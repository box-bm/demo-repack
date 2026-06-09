/**
 * Microfrontend DETAIL: ficha del Pokémon con animaciones Reanimated.
 *
 * Comunicación entre MFEs en acción:
 *  - NO recibe props. Lee el Pokémon seleccionado del STORE COMPARTIDO
 *    (`useAppStore(s => s.selected)`), que el MFE Pokedex rellenó al tocar una
 *    tarjeta. Dos microfrontends distintos coordinándose por estado compartido.
 *
 * Reanimated en acción:
 *  - Entrada del artwork con resorte (scale + opacity).
 *  - Flotación continua del artwork (withRepeat).
 *  - Barras de estadísticas que se llenan con animación escalonada.
 *
 * El runtime nativo de Reanimated vive en el HOST; este MFE solo aporta los
 * worklets (transformados por react-native-worklets/plugin en build).
 */
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  fetchPokemonDetail,
  useAppStore,
  emit,
  colors,
  spacing,
  radius,
  typography,
  typeColors,
  type PokemonDetail,
} from '@demo/shared';

export default function DetailApp() {
  const selected = useAppStore((s) => s.selected);
  // Fallback para desarrollo aislado (standalone) sin host: Pikachu.
  const nameOrId = selected?.name ?? 'pikachu';

  const [detail, setDetail] = useState<PokemonDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setDetail(null);
    setError(null);
    fetchPokemonDetail(nameOrId)
      .then((d) => alive && setDetail(d))
      .catch(() => alive && setError(`No se pudo cargar "${nameOrId}"`));
    return () => {
      alive = false;
    };
  }, [nameOrId]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <PokemonDetailView detail={detail} />;
}

function PokemonDetailView({ detail }: { detail: PokemonDetail }) {
  const isFav = useAppStore((s) => s.isFavorite(detail.id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  // --- Animaciones del artwork ---
  const enter = useSharedValue(0); // 0 -> 1 al montar
  const float = useSharedValue(0); // -1 -> 1 flotación continua

  useEffect(() => {
    enter.value = withSpring(1, { damping: 9, stiffness: 90 });
    // Flotación infinita arriba/abajo.
    float.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400 }),
        withTiming(-1, { duration: 1400 }),
      ),
      -1,
      true,
    );
  }, [detail.id, enter, float]);

  const artworkStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { scale: 0.6 + enter.value * 0.4 },
      { translateY: float.value * 8 },
    ],
  }));

  const accent = typeColors[detail.types[0] ?? 'normal'] ?? colors.primary;

  const onFav = () => {
    toggleFavorite({
      id: detail.id,
      name: detail.name,
      artworkUrl: detail.artworkUrl,
    });
    emit('toast:show', {
      message: `${detail.name} ${isFav ? 'quitado de' : 'añadido a'} favoritos`,
      kind: 'success',
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.hero, { backgroundColor: accent + '22' }]}>
        <Animated.Image
          source={{ uri: detail.artworkUrl }}
          style={[styles.artwork, artworkStyle]}
        />
        <Text style={styles.id}>#{String(detail.id).padStart(3, '0')}</Text>
        <Text style={styles.name}>{detail.name}</Text>

        <View style={styles.typeRow}>
          {detail.types.map((t) => (
            <View
              key={t}
              style={[
                styles.typeChip,
                { backgroundColor: typeColors[t] ?? colors.surfaceAlt },
              ]}
            >
              <Text style={styles.typeText}>{t}</Text>
            </View>
          ))}
        </View>

        <Pressable
          style={[styles.favBtn, isFav && { backgroundColor: colors.accent }]}
          onPress={onFav}
        >
          <Text style={[styles.favText, isFav && { color: '#1a1a1a' }]}>
            {isFav ? '★ En favoritos' : '☆ Añadir a favoritos'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        <Meta label="Altura" value={`${detail.heightDm / 10} m`} />
        <Meta label="Peso" value={`${detail.weightHg / 10} kg`} />
        <Meta label="Habilidades" value={String(detail.abilities.length)} />
      </View>

      <Text style={styles.sectionTitle}>Estadísticas base</Text>
      {detail.stats.map((s, i) => (
        <StatBar
          key={s.name}
          name={s.name}
          value={s.value}
          color={accent}
          delay={i * 90}
        />
      ))}
    </ScrollView>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <Animated.View entering={FadeInDown.springify()} style={styles.meta}>
      <Text style={styles.metaValue}>{value}</Text>
      <Text style={styles.metaLabel}>{label}</Text>
    </Animated.View>
  );
}

const MAX_STAT = 255;

function StatBar({
  name,
  value,
  color,
  delay,
}: {
  name: string;
  value: number;
  color: string;
  delay: number;
}) {
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration: 700 }));
  }, [value, delay, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: progress.value * (value / MAX_STAT) * trackWidth,
  }));

  return (
    <View style={styles.statRow}>
      <Text style={styles.statName}>{name}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <View
        style={styles.statTrack}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View
          style={[styles.statFill, { backgroundColor: color }, fillStyle]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xxl },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  error: { ...typography.body, color: colors.error },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  artwork: { width: 200, height: 200 },
  id: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },
  name: {
    ...typography.title,
    color: colors.text,
    textTransform: 'capitalize',
  },
  typeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  typeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  typeText: {
    ...typography.caption,
    color: '#fff',
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  favBtn: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  favText: { ...typography.body, color: colors.accent, fontWeight: '700' },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.lg,
  },
  meta: { alignItems: 'center' },
  metaValue: { ...typography.heading, color: colors.text },
  metaLabel: { ...typography.caption, color: colors.textMuted },
  sectionTitle: {
    ...typography.heading,
    color: colors.accent,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  statName: {
    ...typography.caption,
    color: colors.textMuted,
    width: 64,
    textTransform: 'capitalize',
  },
  statValue: {
    ...typography.caption,
    color: colors.text,
    width: 32,
    textAlign: 'right',
  },
  statTrack: {
    flex: 1,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  statFill: { height: 10, borderRadius: radius.pill },
});
