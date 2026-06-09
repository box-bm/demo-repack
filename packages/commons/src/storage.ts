/**
 * Servicio de almacenamiento compartido — patrón "contrato en commons,
 * implementación en el host".
 *
 * commons NO puede depender de módulos nativos (AsyncStorage, Keychain): es un
 * paquete JS puro que viaja por Module Federation. Así que define únicamente el
 * CONTRATO (`KeyValueStore`) y dos "ranuras": `local` y `secure`.
 *
 * El HOST —que sí tiene los módulos nativos linkeados— inyecta las
 * implementaciones reales al arrancar (`configureStorage`). Los dominios
 * consumen `localStorage` / `secureStorage` sin saber qué hay detrás.
 *
 * Es el mismo principio que con Reanimated: lo nativo vive en el host; los
 * dominios usan un contrato estable.
 */

/** Interfaz mínima de un almacén clave-valor asíncrono. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** Implementación por defecto en memoria (para desarrollo aislado / tests). */
function memoryStore(label: string): KeyValueStore {
  const map = new Map<string, string>();
  return {
    async getItem(k) {
      return map.has(k) ? (map.get(k) as string) : null;
    },
    async setItem(k, v) {
      console.warn(
        `[commons/storage] usando memoria (${label}); el host no inyectó implementación nativa.`,
      );
      map.set(k, v);
    },
    async removeItem(k) {
      map.delete(k);
    },
  };
}

let localImpl: KeyValueStore = memoryStore('local');
let secureImpl: KeyValueStore = memoryStore('secure');

/**
 * El host llama esto al arrancar para inyectar las implementaciones nativas.
 * @param impls.local  respaldo local (p.ej. AsyncStorage)
 * @param impls.secure respaldo seguro (p.ej. Keychain)
 */
export function configureStorage(impls: {
  local?: KeyValueStore;
  secure?: KeyValueStore;
}): void {
  if (impls.local) localImpl = impls.local;
  if (impls.secure) secureImpl = impls.secure;
}

/** Almacenamiento local (no cifrado). Lo inyecta el host con AsyncStorage. */
export const localStorage: KeyValueStore = {
  getItem: (k) => localImpl.getItem(k),
  setItem: (k, v) => localImpl.setItem(k, v),
  removeItem: (k) => localImpl.removeItem(k),
};

/** Almacenamiento seguro (cifrado/Keychain). Lo inyecta el host con Keychain. */
export const secureStorage: KeyValueStore = {
  getItem: (k) => secureImpl.getItem(k),
  setItem: (k, v) => secureImpl.setItem(k, v),
  removeItem: (k) => secureImpl.removeItem(k),
};
