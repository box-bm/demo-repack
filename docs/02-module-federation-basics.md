# 02 · Module Federation, conceptos

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · **02 Module Federation** · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

## Vocabulario

- **Host** (a veces "shell" o "container app"): la app que **consume** microfrontends. Es el único binario nativo.
- **Remote**: un microfrontend que **expone** módulos para que otros los consuman. Es un bundle JS servido por separado.
- **Exposes**: el mapa de módulos que un remote publica. Ej.: `'./PokedexApp' → ./src/PokedexApp.tsx`.
- **Remotes**: el mapa de remotes que un host consume, cada uno apuntando a un **manifiesto**.
- **Shared**: librerías que host y remotes comparten **como una sola instancia** (singletons).
- **Manifiesto** (`mf-manifest.json`): lo genera cada remote en build; describe qué expone y qué chunks cargar. Lo descarga el host para resolver el remote en runtime.

## El flujo en runtime

```
1. El host arranca con React, RN y los "shared" cargados (eager).
2. El usuario navega a una pantalla que hace import('Pokedex/PokedexApp').
3. Module Federation 2.0 descarga http://localhost:9001/ios/mf-manifest.json
4. A partir del manifiesto, el ScriptManager de Re.Pack descarga:
     - Pokedex.container.js.bundle        (el "contenedor" del remote)
     - __federation_expose_PokedexApp...  (el módulo expuesto)
     - vendors-*.chunk.bundle             (solo lo que el host NO tenía ya)
5. Se resuelve el import() y React monta el componente.
```

Lo puedes **ver** en los logs del dev-server del host (lo instrumentamos en `apps/host/index.js`):

```
[ScriptManager] resolving {"scriptId": "Pokedex"}
[ScriptManager] loading remote bundle: http://localhost:9001/ios/Pokedex.container.js.bundle
[ScriptManager] loading remote bundle: http://localhost:9001/ios/__federation_expose_PokedexApp.chunk.bundle
```

## `shared` y los singletons — el concepto más importante

Si el host y el MFE Pokedex tuvieran cada uno **su propia** copia de React, tendrías dos motores de React intentando manejar el mismo árbol → errores de hooks, contextos que no se ven, etc. Por eso ciertas librerías se declaran `shared` con `singleton: true`: en runtime existe **una sola** instancia, y el primer contenedor que la carga la provee a los demás.

- En el **host** van `eager: true` → se incluyen en el bundle inicial (el host siempre las necesita ya).
- En los **remotes** van `eager: false` → NO las meten en su bundle; las toman de la instancia que ya cargó el host. Por eso el bundle de un remote es pequeño.

### Fuente única de verdad: `packages/shared/mf-shared.mjs`

Host y MFEs **deben** declarar exactamente el mismo conjunto de `shared` (mismas versiones). Cualquier divergencia rompe el contrato. Para no duplicar y desincronizar, centralizamos la lista en una función que ambos importan:

```js
// packages/shared/mf-shared.mjs (resumido)
export function makeSharedDeps(deps, { eager }) {
  const shared = {
    react: { singleton: true, eager, requiredVersion: deps.react },
    'react-native': { singleton: true, eager, requiredVersion: deps['react-native'] },
    // Nuestro bus + store. DEBE ser singleton para que crucen entre MFEs.
    '@demo/shared': { singleton: true, eager, requiredVersion: false },
  };
  // navegación, safe-area, screens… solo si el contenedor las usa.
  return shared;
}
```

El host la llama con `eager: true`; cada remote con `eager: false`. Una sola lista, dos modos.

> 💡 `@demo/shared` siendo singleton es lo que hace posible la **comunicación entre microfrontends**: el event bus y el store son la MISMA instancia en memoria para todos. Lo desarrollamos en la capa 2.

## Por qué `mf-manifest.json` y no una URL de bundle directa

Module Federation **1.0** apuntaba el host directamente al bundle del contenedor. **2.0** introduce un manifiesto intermedio que describe versiones, dependencias compartidas y chunks. Eso habilita resolución de versiones más inteligente, preload y mejores devtools. En la config verás:

```js
remotes: {
  Pokedex: `Pokedex@http://localhost:9001/${platform}/mf-manifest.json`,
}
```

El `${platform}` (ios/android) hace que cada plataforma descargue su propio manifiesto y bundles.

← [01 · Setup monorepo](01-setup-monorepo.md) · Siguiente: [03 · Host + primer MFE (código) →](03-host-y-primer-mfe.md)
