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
import { loadRemote } from '@module-federation/runtime';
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

type RemoteModule = { default: ComponentType };

/**
 * Crea un componente de pestaña a partir de un `import()` federado.
 *
 * Reintentar exige DOS cosas, porque el fallo queda guardado en dos sitios:
 *  - `React.lazy` cachea la promesa rechazada → hay que crear un `lazy` nuevo.
 *  - El bundler cachea el módulo que falló → repetir el `import()` devuelve el
 *    mismo fallo, así que el reintento pide el módulo con `loadRemote`.
 * La primera carga sigue usando `import()`: es lo que hace que el bundler
 * inicialice Module Federation (sin él, `loadRemote` falla con RUNTIME-009).
 */
function withRemote(name: string, id: string, importer: () => Promise<RemoteModule>) {
  const retryRemote = () =>
    lazy(async () => {
      const remote = await loadRemote<RemoteModule>(id);
      if (!remote) throw new Error(`No se encontró ${id}`);
      return remote;
    });

  return function DomainTab() {
    const [Remote, setRemote] = useState(() => lazy(importer));
    return (
      <RemoteErrorBoundary name={name} onRetry={() => setRemote(retryRemote())}>
        <Suspense fallback={<Loading name={name} />}>
          <Remote />
        </Suspense>
      </RemoteErrorBoundary>
    );
  };
}

export const CatalogoTab = withRemote(
  'Catálogo',
  'Catalogo/CatalogoApp',
  () => import('Catalogo/CatalogoApp'),
);
export const EquipoTab = withRemote(
  'Equipo',
  'Equipo/EquipoApp',
  () => import('Equipo/EquipoApp'),
);
export const CuentaTab = withRemote(
  'Cuenta',
  'Cuenta/CuentaApp',
  () => import('Cuenta/CuentaApp'),
);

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
