/**
 * Punto de entrada del HOST.
 *
 * Además de registrar la app, aquí configuramos el `ScriptManager` de Re.Pack,
 * que es quien físicamente descarga y ejecuta los bundles de los microfrontends
 * en runtime. Le damos AsyncStorage como caché para que, una vez descargado un
 * remoto, quede disponible sin volver a pedirlo al servidor (útil offline y
 * para arranques en frío). La RESOLUCIÓN de qué URL cargar la hace
 * automáticamente Module Federation 2.0 a partir del `mf-manifest.json`
 * declarado en `remotes` (ver rspack.config.mjs).
 */
import { ScriptManager } from '@callstack/repack/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppRegistry } from 'react-native';

import App from './App';
import { name as appName } from './app.json';

// Caché de bundles remotos en AsyncStorage.
// Solo en release: en desarrollo queremos descargar SIEMPRE la última versión
// del microfrontend (si cacheáramos, al editar un MFE seguiríamos viendo el
// bundle viejo). En producción, cachear permite arranques en frío y uso offline.
if (!__DEV__) {
  ScriptManager.shared.setStorage(AsyncStorage);
}

// Log didáctico: ver en consola cada bundle de microfrontend que se descarga.
ScriptManager.shared.on('resolving', (...args) => {
  console.log('[ScriptManager] resolving', ...args);
});
ScriptManager.shared.on('loading', (script) => {
  console.log('[ScriptManager] loading remote bundle:', script.locator.url);
});

AppRegistry.registerComponent(appName, () => App);
