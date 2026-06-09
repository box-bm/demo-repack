/**
 * Implementación NATIVA del almacenamiento SEGURO, respaldada por el Keychain
 * de iOS (react-native-keychain).
 *
 * Vive en el HOST porque es código nativo (no viaja por Module Federation). El
 * host la inyecta en `@demo/commons` (`configureStorage({ secure })`) para que
 * los dominios usen el contrato `secureStorage` sin conocer Keychain.
 *
 * Mapeo clave→service: Keychain guarda credenciales por "service"; usamos un
 * service namespaced por cada clave para tener un almacén clave-valor.
 */
import * as Keychain from 'react-native-keychain';
import type { KeyValueStore } from '@demo/commons';

const serviceFor = (key: string) => `com.demo.repack.secure/${key}`;

export const keychainStore: KeyValueStore = {
  async getItem(key) {
    const result = await Keychain.getGenericPassword({ service: serviceFor(key) });
    return result ? result.password : null;
  },

  async setItem(key, value) {
    await Keychain.setGenericPassword(key, value, {
      service: serviceFor(key),
      // Disponible solo cuando el dispositivo está desbloqueado.
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED,
    });
  },

  async removeItem(key) {
    await Keychain.resetGenericPassword({ service: serviceFor(key) });
  },
};
