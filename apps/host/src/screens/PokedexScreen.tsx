/**
 * Pantalla que monta el microfrontend Pokedex.
 *
 * Toda la "magia" de Module Federation está en estas dos líneas:
 *
 *    const Pokedex = React.lazy(() => import('Pokedex/PokedexApp'));
 *
 * `'Pokedex/PokedexApp'` no es un archivo local: es `<nombreRemoto>/<expose>`.
 * En build, Rspack/MF lo deja como una importación dinámica que en runtime
 * resuelve el manifiesto del remoto (declarado en rspack.config.mjs), descarga
 * su bundle vía ScriptManager y devuelve el componente. `Suspense` muestra el
 * fallback mientras se descarga; el ErrorBoundary captura fallos de red/server.
 */
import { Suspense, lazy, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@demo/shared';

import { RemoteErrorBoundary } from '../components/RemoteErrorBoundary';

const PokedexApp = lazy(() => import('Pokedex/PokedexApp'));

function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingText}>
        Descargando microfrontend Pokedex…
      </Text>
    </View>
  );
}

export default function PokedexScreen() {
  // `key` permite forzar un remount al reintentar tras un error.
  const [attempt, setAttempt] = useState(0);

  return (
    <RemoteErrorBoundary
      name="Pokedex"
      onRetry={() => setAttempt((n) => n + 1)}
    >
      <Suspense fallback={<Loading />}>
        <PokedexApp key={attempt} />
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
