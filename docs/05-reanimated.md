# 05 · Reanimated en un microfrontend

> [00 Intro](00-intro.md) · [01 Setup](01-setup-monorepo.md) · [02 MF](02-module-federation-basics.md) · [03 Host + 1er MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · **05 Reanimated** · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

Reanimated es el caso perfecto para entender la frontera **nativo vs. JavaScript** en microfrontends, porque tiene **las dos partes**:

- Una parte **nativa** (el motor de animaciones que corre en el hilo de UI). → vive en el **binario del host**.
- Una parte **JavaScript** (tus _worklets_: las funciones de animación que escribes). → viaja en el bundle del **MFE**.

El MFE `Detail` anima con Reanimated, pero **no** trae el motor nativo: lo toma del host. Esa es la idea clave.

## Pieza 1 · Nativo en el host (una sola vez)

Reanimated 4 se instala en el **host** (el único binario) y se compila con los pods:

```bash
# apps/host/package.json
"react-native-reanimated": "4.4.1",
"react-native-worklets": "0.9.1"   # Reanimated 4 separó los worklets a su propio paquete
```

```bash
pnpm install
pnpm --filter @demo/host pods    # codegen + compila RNReanimated y RNWorklets
pnpm ios                          # rebuild NATIVO (no basta recargar JS)
```

> ⚠️ Cualquier cambio nativo (añadir Reanimated, un TurboModule, etc.) obliga a **recompilar el binario**. Recargar el bundle JS no basta. Esto es justo lo que Module Federation **no** puede entregar por la red: solo JavaScript.

## Pieza 2 · El plugin de worklets en babel (en cada MFE que anime)

Reanimated 4 transforma las funciones marcadas como worklet con un plugin de babel. Va en el `babel.config.js` de **todo contenedor que use Reanimated** (el host y el MFE Detail):

```js
// babel.config.js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets/plugin'],
};
```

## Pieza 3 · Re.Pack + Rspack: `ReanimatedPlugin`

Con Re.Pack, la transformación de worklets la corre `babel-swc-loader`. Para que no se añadan reglas redundantes y se silencien los warnings del build, se añade el plugin de Re.Pack en el `rspack.config.mjs` (host y MFE):

```js
import { ReanimatedPlugin } from '@callstack/repack-plugin-reanimated';
// ...
plugins: [
  new Repack.RepackPlugin(),
  new ReanimatedPlugin({ unstable_disableTransform: true }),
],
```

`unstable_disableTransform: true` delega la transformación a babel (pieza 2), evitando duplicarla.

## Pieza 4 · Reanimated como singleton compartido

`react-native-reanimated` y `react-native-worklets` se declaran `shared` singleton (en `mf-shared.mjs`): `eager: true` en el host (provee la instancia y el runtime nativo), `eager: false` en el MFE. Si no fuesen singletons, habría dos runtimes de Reanimated peleándose → cuelgues y animaciones rotas.

## El código (MFE Detail)

`packages/mfe-detail/src/DetailApp.tsx` usa APIs estándar de Reanimated; el hecho de estar en un microfrontend remoto es transparente:

```tsx
const enter = useSharedValue(0);
const float = useSharedValue(0);

useEffect(() => {
  enter.value = withSpring(1, { damping: 9, stiffness: 90 });     // entrada con resorte
  float.value = withRepeat(                                        // flotación infinita
    withSequence(withTiming(1, { duration: 1400 }), withTiming(-1, { duration: 1400 })),
    -1, true,
  );
}, []);

const artworkStyle = useAnimatedStyle(() => ({   // ← worklet (corre en el hilo de UI)
  opacity: enter.value,
  transform: [{ scale: 0.6 + enter.value * 0.4 }, { translateY: float.value * 8 }],
}));
```

Y las **barras de estadísticas** se llenan con animación escalonada (`withDelay` por índice), animando el ancho hacia su valor proporcional. Todo eso son worklets que el plugin serializa y el runtime del host ejecuta.

## Cómo verificarlo

1. `pnpm dev:host`, `pnpm dev:detail` (y `pnpm dev:pokedex`), luego `pnpm ios`.
2. Home → Abrir Pokedex → toca un Pokémon → el host navega a **Detalle (microfrontend)**.
3. Observa: el artwork entra con un resorte y flota; las barras de stats se llenan de forma escalonada. Esas animaciones corren en JavaScript que **se descargó por la red** (del MFE Detail en `:9002`), usando el motor nativo de Reanimated que está **en el binario del host**.

## La conclusión para el equipo

- **Nativo = en el binario.** Reanimated, módulos nativos, Keychain… se deciden y compilan a nivel host. No se entregan por MF.
- **JS = por la red.** Las animaciones concretas (worklets), la UI, la lógica de pantalla viajan en el MFE y se pueden actualizar sin pasar por la tienda.
- El reparto de responsabilidades entre "plataforma" (host) y "features" (MFEs) es exactamente esa línea.

← [04 · Comunicación entre MFEs](04-comunicacion-entre-mfes.md) · Siguiente: [06 · Dominios por negocio →](06-dominios-por-negocio.md)
