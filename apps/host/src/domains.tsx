/**
 * Carga de los DOMINIOS remotos como pestañas del shell.
 *
 * Cada dominio (Catálogo, Equipo, Cuenta) es un contenedor remoto que se
 * descarga en runtime. `withRemote` envuelve cada `import()` federado con
 * Suspense (spinner mientras descarga) y un ErrorBoundary (degradar con gracia
 * si su dev-server/deploy no está disponible) — imprescindible en MFEs.
 */
import { Suspense, lazy, useState, type ComponentType } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@demo/ui';

import { RemoteErrorBoundary } from './components/RemoteErrorBoundary';

function Loading({ name }: { name: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>Descargando dominio {name}…</Text>
    </View>
  );
}

/** Crea un componente de pestaña a partir de un `import()` federado. */
function withRemote(name: string, importer: () => Promise<{ default: ComponentType }>) {
  const Remote = lazy(importer);
  return function DomainTab() {
    const [attempt, setAttempt] = useState(0);
    return (
      <RemoteErrorBoundary name={name} onRetry={() => setAttempt((n) => n + 1)}>
        <Suspense fallback={<Loading name={name} />}>
          <Remote key={attempt} />
        </Suspense>
      </RemoteErrorBoundary>
    );
  };
}

export const CatalogoTab = withRemote('Catálogo', () => import('Catalogo/CatalogoApp'));
export const EquipoTab = withRemote('Equipo', () => import('Equipo/EquipoApp'));
export const CuentaTab = withRemote('Cuenta', () => import('Cuenta/CuentaApp'));

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  text: { ...typography.body, color: colors.textMuted },
});
