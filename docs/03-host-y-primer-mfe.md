# 03 · Host + primer microfrontend (código)

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · **03 Host + primer MFE** · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

Aquí conectamos la teoría con el código real de `apps/host` y `packages/mfe-pokedex`.

## 1. Convertir un proyecto RN en host de Re.Pack

El host se generó con el CLI estándar de React Native (`@react-native-community/cli init`, **sin Expo**). Para que use Re.Pack en vez de Metro:

**a) Enrutar los comandos de bundling** — `apps/host/react-native.config.js`:

```js
module.exports = {
  commands: require('@callstack/repack/commands/rspack'),
};
```

Con esto, `react-native start` y `react-native bundle` pasan a usar Re.Pack/Rspack. (Borramos `metro.config.js` porque ya no se usa.)

**b) La config del bundler** — `apps/host/rspack.config.mjs`. Lo esencial:

```js
export default Repack.defineRspackConfig((env) => {
  const { mode, context, platform } = env;
  return {
    mode, context,
    entry: './index.js',
    resolve: { ...Repack.getResolveOptions({ enablePackageExports: true }) },
    output: { uniqueName: 'demo-host' },
    module: {
      rules: [
        { test: /\.[cm]?[jt]sx?$/, use: { loader: '@callstack/repack/babel-swc-loader', parallel: true, options: {} }, type: 'javascript/auto' },
        ...Repack.getAssetTransformRules({ inline: true, maxInlineSize: 256 * 1024 }),
      ],
    },
    plugins: [
      new Repack.RepackPlugin(),
      new Repack.plugins.ModuleFederationPluginV2({
        name: 'HostApp',
        filename: 'HostApp.container.js.bundle',
        dts: false,
        remotes: {
          Pokedex: `Pokedex@http://localhost:9001/${platform}/mf-manifest.json`,
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: true }),
      }),
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
    ],
  };
});
```

Puntos clave:
- `remotes.Pokedex` apunta al **manifiesto** del MFE en su dev-server (`:9001`).
- `shared: makeSharedDeps(..., { eager: true })` → el host trae React/RN/`@demo/shared` en su bundle.
- `IgnorePlugin` silencia una dependencia opcional (`@react-native-masked-view`) que pide `@react-navigation/elements` y que no usamos.

> 🐛 **Gotcha real de esta demo:** leer `package.json` en un `.mjs` con `import pkg from './package.json' with { type: 'json' }` **rompe** el cargador de configs de Re.Pack ("Unexpected identifier 'dependencies'"). Solución robusta: `createRequire`.
>
> ```js
> import { createRequire } from 'node:module';
> const require = createRequire(import.meta.url);
> const pkg = require('./package.json');
> ```
>
> Otro gotcha de comentarios: una ruta como `packages/mfe-*/...` dentro de un comentario `/* */` contiene la secuencia `*/` y **cierra el comentario antes de tiempo**. Cuidado al documentar rutas con comodines.

## 2. El ScriptManager (quién descarga los bundles)

`apps/host/index.js` configura el `ScriptManager` de Re.Pack y registra la app:

```js
import { ScriptManager } from '@callstack/repack/client';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cachea los bundles remotos descargados (útil offline / arranques en frío).
ScriptManager.shared.setStorage(AsyncStorage);

// Logs didácticos: ver cada bundle remoto que se descarga.
ScriptManager.shared.on('loading', (script) => {
  console.log('[ScriptManager] loading remote bundle:', script.locator.url);
});
```

No hace falta resolver URLs a mano: con Module Federation 2.0, la URL sale del manifiesto declarado en `remotes`.

## 3. Consumir el remote — son dos líneas

`apps/host/src/screens/PokedexScreen.tsx`:

```tsx
const PokedexApp = lazy(() => import('Pokedex/PokedexApp'));

export default function PokedexScreen() {
  return (
    <RemoteErrorBoundary name="Pokedex" onRetry={...}>
      <Suspense fallback={<Loading />}>
        <PokedexApp />
      </Suspense>
    </RemoteErrorBoundary>
  );
}
```

- `'Pokedex/PokedexApp'` = `<nombreRemoto>/<exposed>`. No es un archivo en disco.
- `Suspense` muestra un spinner mientras se descarga.
- `RemoteErrorBoundary` (componente propio) captura fallos de red/servidor. **En microfrontends esto no es opcional**: el bundle remoto puede no estar disponible, y sin boundary se cae toda la app.

TypeScript no conoce el módulo remoto, así que declaramos su contrato en `src/remotes.d.ts`:

```ts
declare module 'Pokedex/PokedexApp' {
  import type { ComponentType } from 'react';
  const PokedexApp: ComponentType;
  export default PokedexApp;
}
```

## 4. El microfrontend Pokedex (el remote)

`packages/mfe-pokedex/rspack.config.mjs` es casi igual al host, pero **expone** en vez de consumir:

```js
new Repack.plugins.ModuleFederationPluginV2({
  name: 'Pokedex',
  filename: 'Pokedex.container.js.bundle',
  dts: false,
  exposes: { './PokedexApp': './src/PokedexApp.tsx' },
  shared: makeSharedDeps(pkg.dependencies, { eager: false }), // ← eager:false
});
```

El módulo expuesto (`src/PokedexApp.tsx`) es un **componente plano**: lista + búsqueda de Pokémon usando `@demo/shared`. **No** incluye su propio `NavigationContainer` — cuando va embebido, el contexto de navegación lo provee el host (anidar contenedores de navegación da problemas).

El MFE también tiene un `index.js` "standalone" para desarrollarlo **aislado** en su propio dev-server, sin el host.

## 5. Ejecutar y verificar

```bash
pnpm dev:host        # :8081
pnpm dev:pokedex     # :9001
pnpm ios
```

**Cómo sabes que de verdad es un microfrontend remoto y no código local:**

1. En la pantalla Home pulsa **"Abrir Pokedex"** (o mira los logs al abrirla).
2. En la terminal de `dev:host` aparecen las trazas del `ScriptManager` descargando `Pokedex.container.js.bundle` desde `localhost:9001`.
3. Prueba más fuerte: **mata** el dev-server de Pokedex (`Ctrl+C` en `dev:pokedex`) y abre la pantalla → verás el `RemoteErrorBoundary` ("No se pudo cargar Pokedex"). Vuelve a levantarlo y pulsa **Reintentar** → carga. Eso demuestra que el código **no está** en el binario: viene por la red.

## Qué viene después

- **Capa 2:** un segundo MFE (detalle del Pokémon) y la **comunicación** real entre microfrontends (event bus + store), más Reanimated.
- El bus ya está cableado: la Home del host se suscribe a `pokemon:selected`, y al tocar un Pokémon en la Pokedex (otro bundle) la Home lo refleja. Ese es el primer ejemplo de comunicación cross-MFE.

← [02 · Module Federation](02-module-federation-basics.md) · Siguiente: [04 · Comunicación entre MFEs →](04-comunicacion-entre-mfes.md)
