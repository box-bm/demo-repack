/**
 * Pantalla del host que monta el microfrontend DETAIL (remoto).
 * Misma mecánica que PokedexScreen: lazy import del módulo expuesto +
 * Suspense + ErrorBoundary. El Pokémon a mostrar NO se pasa por props: el MFE
 * lo lee del store compartido.
 */
import { Suspense, lazy, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@demo/shared';

import { RemoteErrorBoundary } from '../components/RemoteErrorBoundary';

const DetailApp = lazy(() => import('Detail/DetailApp'));

function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>Descargando microfrontend Detail…</Text>
    </View>
  );
}

export default function DetailScreen() {
  const [attempt, setAttempt] = useState(0);
  return (
    <RemoteErrorBoundary name="Detail" onRetry={() => setAttempt((n) => n + 1)}>
      <Suspense fallback={<Loading />}>
        <DetailApp key={attempt} />
      </Suspense>
    </RemoteErrorBoundary>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  loadingText: { ...typography.body, color: colors.textMuted },
});
