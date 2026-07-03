# 07 · Almacenamiento local y seguro

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · **07 Storage** · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)
>
> Almacenamiento local (AsyncStorage) y seguro (Keychain) a través de un contrato en commons.

El almacenamiento es otro caso donde se ve la frontera **nativo (host) vs. JavaScript (dominio)**. Ni AsyncStorage ni Keychain pueden viajar por Module Federation (son nativos). El patrón que usamos: **el contrato vive en commons, la implementación nativa la inyecta el host, y los dominios consumen el contrato.**

## El contrato (commons)

`packages/commons/src/storage.ts` define una interfaz mínima y dos "ranuras", con una implementación por defecto en memoria:

```ts
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const localStorage: KeyValueStore = /* delega en la impl inyectada */;
export const secureStorage: KeyValueStore = /* delega en la impl inyectada */;

export function configureStorage(impls: { local?: KeyValueStore; secure?: KeyValueStore }): void;
```

commons **no** importa ningún módulo nativo. Si nadie inyecta nada, cae a un store en memoria (útil para desarrollo aislado de un dominio).

## La implementación nativa (host)

El host es el único con módulos nativos linkeados, así que provee las implementaciones reales al arrancar (`apps/host/index.js`):

```js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { keychainStore } from './src/secureStore';

configureStorage({ local: AsyncStorage, secure: keychainStore });
```

- **local → AsyncStorage**: `AsyncStorage` ya cumple la interfaz `KeyValueStore` tal cual.
- **secure → Keychain**: un pequeño adaptador (`apps/host/src/secureStore.ts`) envuelve `react-native-keychain` sobre la misma interfaz, mapeando cada clave a un `service` del Keychain:

```ts
import * as Keychain from 'react-native-keychain';

export const keychainStore: KeyValueStore = {
  getItem:   async (key) => (await Keychain.getGenericPassword({ service: svc(key) }))?.password ?? null,
  setItem:   async (key, value) => { await Keychain.setGenericPassword(key, value, { service: svc(key), accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED }); },
  removeItem: async (key) => { await Keychain.resetGenericPassword({ service: svc(key) }); },
};
```

> ⚠️ Keychain es **nativo** → requiere `pod install` + **recompilar el binario** (no basta recargar JS). Igual que con Reanimated.

## El consumo (dominios)

Los dominios solo conocen el contrato. No importan AsyncStorage ni Keychain.

### Local — el dominio Equipo

"Mi equipo" se persiste con `localStorage` a través del `team` slice de commons (`packages/commons/src/team.ts`): cada cambio llama a `localStorage.setItem`, y al arrancar el host hidrata con `useTeamStore.getState().hydrate()`. Resultado: marcas un Pokémon en Catálogo y sigue ahí tras reiniciar la app.

### Seguro — el dominio Cuenta

El gestor de PIN (`packages/mfe-cuenta/src/PinManager.tsx`) usa `secureStorage`:

```ts
await secureStorage.setItem('pin', value);          // guardar (cifrado en Keychain)
const stored = await secureStorage.getItem('pin');  // verificar
await secureStorage.removeItem('pin');              // eliminar
```

El dominio no sabe que detrás hay Keychain: si mañana cambiamos a otro backend seguro, el dominio no se entera.

## Local vs. seguro: cuándo cada uno

| | `localStorage` (AsyncStorage) | `secureStorage` (Keychain) |
|--|------------------------------|----------------------------|
| Cifrado | No | Sí (lo gestiona el sistema) |
| Uso | preferencias, caché, datos no sensibles ("mi equipo") | tokens, PIN, secretos, credenciales |
| Coste | barato/rápido | algo más lento, límite de tamaño |

> 🔒 Nota de seguridad: nunca guardes secretos (tokens, PIN) en AsyncStorage —no está cifrado—. En producción, además, no guardes el PIN en claro ni siquiera en Keychain: guarda un **hash**. Aquí lo guardamos directo solo para que la demo sea legible.

## Verificación

1. `pnpm dev:host`, `dev:catalogo`, `dev:equipo`, `dev:cuenta`, `pnpm ios`.
2. **Local:** marca Pokémon en Catálogo → aparecen en "Mi equipo" → mata y relanza la app → siguen ahí (AsyncStorage).
3. **Seguro:** en Cuenta crea un PIN → "Guardar PIN" → el panel pasa a "PIN guardado de forma cifrada" → "Verificar" con el PIN correcto muestra "✓ PIN correcto" → relanza la app → el PIN sigue guardado (Keychain).

(Ambos flujos verificados en el simulador durante el desarrollo de esta capa.)

← [06 · Dominios por negocio](06-dominios-por-negocio.md) · Siguiente: [08 · Módulo nativo (TurboModule) →](08-modulo-nativo-turbomodule.md)
