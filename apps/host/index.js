/**
 * Punto de entrada del HOST (shell del super-app).
 *
 * Responsabilidades de arranque, todas de NIVEL PLATAFORMA:
 *  1. ScriptManager de Re.Pack: descarga/ejecuta los bundles de los dominios en
 *     runtime (resolución vía mf-manifest.json declarado en remotes). En release
 *     se cachean en AsyncStorage; en dev no, para iterar con la última versión.
 *  2. Inyectar las implementaciones NATIVAS del servicio de storage de commons:
 *     el host es el único con módulos nativos, así que respalda `localStorage`
 *     con AsyncStorage. (El `secureStorage`/Keychain se añade en el paso siguiente.)
 *  3. Hidratar el estado transversal de equipo desde el storage.
 */
import { ScriptManager } from '@callstack/repack/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppRegistry } from 'react-native';
import { configureStorage, useTeamStore } from '@demo/commons';

import App from './App';
import { name as appName } from './app.json';
import { keychainStore } from './src/secureStore';

// 1. Caché de bundles remotos (solo release).
if (!__DEV__) {
  ScriptManager.shared.setStorage(AsyncStorage);
}
ScriptManager.shared.on('loading', (script) => {
  console.log('[ScriptManager] cargando bundle de dominio:', script.locator.url);
});

// 2. El host inyecta las implementaciones nativas del storage en commons:
//    - local  → AsyncStorage (no cifrado)
//    - secure → Keychain (cifrado por el sistema)
//    A partir de aquí, un dominio que use `localStorage`/`secureStorage` de
//    @demo/commons escribe en el módulo nativo correspondiente, sin conocerlo.
configureStorage({ local: AsyncStorage, secure: keychainStore });

// 3. Hidratar "mi equipo" persistido (lo usan Catálogo, Equipo y Cuenta).
void useTeamStore.getState().hydrate();

AppRegistry.registerComponent(appName, () => App);
