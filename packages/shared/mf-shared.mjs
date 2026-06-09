/**
 * Fuente única de verdad para las dependencias COMPARTIDAS de Module Federation.
 *
 * Host y microfrontends deben declarar exactamente el mismo conjunto de
 * `shared` (mismas versiones, mismos singletons). Cualquier divergencia hace
 * que MF cree instancias duplicadas (dos Reacts, dos stores...) y rompe hooks,
 * navegación y nuestro estado compartido. Por eso esta lógica vive en un solo
 * sitio y la importan tanto `apps/host/rspack.config.mjs` como cada
 * `rspack.config.mjs` de los paquetes `packages/mfe-<nombre>`.
 *
 * @param {Record<string,string>} deps  El objeto `dependencies` del package.json del contenedor.
 * @param {{ eager: boolean }} opts      `eager: true` en el host (van en el bundle inicial),
 *                                        `eager: false` en los remotes (los toman del host).
 */
export function makeSharedDeps(deps, { eager }) {
  // react, react-native y @demo/shared SIEMPRE se comparten (todo MFE los usa).
  const shared = {
    react: { singleton: true, eager, requiredVersion: deps.react },
    'react-native': {
      singleton: true,
      eager,
      requiredVersion: deps['react-native'],
    },
    // Núcleo compartido (bus de eventos + store global). DEBE ser singleton
    // para que eventos y estado crucen las fronteras entre microfrontends.
    // requiredVersion:false porque es un paquete de workspace (no versionado en npm).
    '@demo/shared': { singleton: true, eager, requiredVersion: false },
  };

  // El resto son singletons "según se usen": cada contenedor solo los declara si
  // realmente los tiene como dependencia. El host (que los lista todos y va
  // eager) provee la instancia; un remoto que no navega simplemente no los pide.
  const optional = [
    '@react-navigation/native',
    '@react-navigation/native-stack',
    'react-native-safe-area-context',
    'react-native-screens',
    'react-native-reanimated',
    'react-native-worklets',
  ];
  for (const name of optional) {
    if (deps[name]) {
      shared[name] = {
        singleton: true,
        eager,
        version: deps[name],
        requiredVersion: deps[name],
      };
    }
  }

  return shared;
}
