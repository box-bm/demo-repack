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
  // react, react-native y los commons (@demo/commons, @demo/ui) SIEMPRE se
  // comparten: todo dominio los usa.
  const shared = {
    react: { singleton: true, eager, requiredVersion: deps.react },
    'react-native': {
      singleton: true,
      eager,
      requiredVersion: deps['react-native'],
    },
    // Plataforma compartida (endpoints, bus, sesión, storage, equipo). DEBE ser
    // singleton para que eventos y estado crucen las fronteras entre dominios.
    // requiredVersion:false porque son paquetes de workspace (no versionados en npm).
    '@demo/commons': { singleton: true, eager, requiredVersion: false },
    '@demo/ui': { singleton: true, eager, requiredVersion: false },
  };

  // Singletons NATIVOS: SIEMPRE deben compartirse, aunque un dominio los use
  // solo de forma transitiva (p.ej. @react-navigation/native-stack arrastra
  // safe-area-context y screens). Si no se comparten, el dominio bundlea su
  // propia copia y al registrar la vista nativa explota con:
  //   "Tried to register two views with the same name RNCSafeAreaProvider".
  // El host las provee eager; los dominios las consumen de esa única instancia.
  const alwaysNative = [
    'react-native-safe-area-context',
    'react-native-screens',
    'react-native-reanimated',
    'react-native-worklets',
  ];
  for (const name of alwaysNative) {
    shared[name] = {
      singleton: true,
      eager,
      // version solo si el contenedor la declara; si llega transitiva, basta
      // con el singleton (la versión la fija el host que la provee).
      ...(deps[name] ? { version: deps[name], requiredVersion: deps[name] } : {}),
    };
  }

  // Librerías JS de navegación: solo se comparten si el contenedor las declara.
  // El host las lista todas (eager); un dominio sin navegación propia no las pide.
  const optionalJs = [
    '@react-navigation/native',
    '@react-navigation/native-stack',
    '@react-navigation/bottom-tabs',
  ];
  for (const name of optionalJs) {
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
