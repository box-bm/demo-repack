/**
 * Pantalla DETALLE del dominio Catálogo (con animaciones Reanimated).
 *
 * Recibe el Pokémon por los PARAMS de la navegación interna del dominio
 * (no por estado global): el flujo Lista→Detalle es privado de Catálogo.
 * El botón de equipo usa el `team` store transversal de @demo/commons.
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
import { useRoute, type RouteProp } from '@react-navigation/native';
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
  emit,
  fetchPokemonDetail,
  useTeamStore,
  type PokemonDetail,
} from '@demo/commons';
import { Chip, colors, radius, spacing, typeColors, typography } from '@demo/ui';

import type { CatalogoParamList } from '../navigation/CatalogoNavigator';

export default function DetalleScreen() {
  const route = useRoute<RouteProp<CatalogoParamList, 'Detalle'>>();
  const { name } = route.params;

  const [detail, setDetail] = useState<PokemonDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setDetail(null);
    setError(null);
    fetchPokemonDetail(name)
      .then((d) => alive && setDetail(d))
      .catch(() => alive && setError(`No se pudo cargar "${name}"`));
    return () => {
      alive = false;
    };
  }, [name]);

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
  return <DetalleView detail={detail} />;
}

function DetalleView({ detail }: { detail: PokemonDetail }) {
  const isInTeam = useTeamStore((s) => s.isInTeam(detail.id));
  const toggle = useTeamStore((s) => s.toggle);

  const enter = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    enter.value = withSpring(1, { damping: 9, stiffness: 90 });
    float.value = withRepeat(
      withSequence(withTiming(1, { duration: 1400 }), withTiming(-1, { duration: 1400 })),
      -1,
      true,
    );
  }, [detail.id, enter, float]);

  const artworkStyle = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [{ scale: 0.6 + enter.value * 0.4 }, { translateY: float.value * 8 }],
  }));

  const accent = typeColors[detail.types[0] ?? 'normal'] ?? colors.primary;

  const onToggle = () => {
    toggle({ id: detail.id, name: detail.name, artworkUrl: detail.artworkUrl });
    emit('toast:show', {
      message: `${detail.name} ${isInTeam ? 'quitado de' : 'añadido a'} tu equipo`,
      kind: 'success',
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.hero, { backgroundColor: accent + '22' }]}>
        <Animated.Image source={{ uri: detail.artworkUrl }} style={[styles.artwork, artworkStyle]} />
        <Text style={styles.id}>#{String(detail.id).padStart(3, '0')}</Text>
        <Text style={styles.name}>{detail.name}</Text>

        <View style={styles.typeRow}>
          {detail.types.map((t) => (
            <Chip key={t} label={t} type={t} />
          ))}
        </View>

        <Pressable
          style={[styles.teamBtn, isInTeam && { backgroundColor: colors.accent }]}
          onPress={onToggle}
        >
          <Text style={[styles.teamText, isInTeam && { color: '#1a1a1a' }]}>
            {isInTeam ? '★ En tu equipo' : '☆ Añadir a tu equipo'}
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
        <StatBar key={s.name} name={s.name} value={s.value} color={accent} delay={i * 90} />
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
      <View style={styles.statTrack} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
        <Animated.View style={[styles.statFill, { backgroundColor: color }, fillStyle]} />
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
  name: { ...typography.title, color: colors.text, textTransform: 'capitalize' },
  typeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  teamBtn: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  teamText: { ...typography.body, color: colors.accent, fontWeight: '700' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: spacing.lg },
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
  statValue: { ...typography.caption, color: colors.text, width: 32, textAlign: 'right' },
  statTrack: {
    flex: 1,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  statFill: { height: 10, borderRadius: radius.pill },
});
