# 09 · Ofuscación de código JS

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · **09 Ofuscación** · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

Los bundles de los dominios **se descargan por red**, así que proteger el JavaScript de un squad (su lógica de negocio, sus cadenas) tiene valor real. Aquí ofuscamos el dominio **Cuenta** con `javascript-obfuscator`, integrado en el pipeline de Re.Pack/Rspack.

## Las tres capas (de menos a más protección)

1. **Minify + mangle (terser)** — lo hace Re.Pack en cualquier build de producción. Renombra identificadores locales y compacta. **No** oculta cadenas (`'PIN seguro'` sigue legible).
2. **Ofuscación a nivel fuente (`javascript-obfuscator`)** — string array codificado, control-flow flattening, etc. Oculta cadenas y dificulta el reversing. Es lo que añadimos en esta capa.
3. **Bytecode Hermes** — en release, RN compila el JS a bytecode Hermes (`.hbc`), que **ya no es texto legible**. Re.Pack ofrece `HermesBytecodePlugin` para los chunks remotos.

> **Nota honesta:** en una app RN con Hermes, la capa (3) es la protección principal. La ofuscación a nivel fuente es **defensa en profundidad** y es **especialmente relevante si sirves los remotos como JS plano** (sin Hermes). No la vendas como "la" protección; véndela como una capa más.

## El detalle técnico que importa: loader ❌ vs plugin ✅

El instinto es aplicar la ofuscación con un **loader** (transformar cada archivo fuente). **Eso rompe el bundle**:

```
// el loader ofusca ANTES de que Rspack resuelva módulos:
require('react')   →   require(decode(0x148))   // expresión dinámica
// → Rspack: "Module not found: Can't resolve 'react'"
```

`javascript-obfuscator` mueve TODAS las cadenas a un array codificado, **incluidos los strings de `require()`**. Como Rspack resuelve los módulos analizando `require('literal')` estáticamente, al volverlos dinámicos no encuentra nada. (`tools/obfuscation/loader.cjs` se conserva con un aviso, como anti-patrón.)

La forma **correcta** es un **plugin** que ofusca el **asset ya empaquetado**, en `processAssets`, **después** de que Rspack resolvió todo: en el bundle final los `require` ya son `__webpack_require__(123)` con ids **numéricos**, que la ofuscación no rompe. Ver `tools/obfuscation/plugin.cjs`:

```js
compilation.hooks.processAssets.tap(
  { name, stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_TRANSFER }, // tras minify
  (assets) => {
    for (const name of Object.keys(assets)) {
      if (!this.test.test(name)) continue;               // solo el chunk del dominio
      const code = assets[name].source().toString();
      const out = JavaScriptObfuscator.obfuscate(code, preset).getObfuscatedCode();
      compilation.updateAsset(name, new sources.RawSource(out));
    }
  },
);
```

En `packages/mfe-cuenta/rspack.config.mjs` se añade el plugin **solo en producción y con `OBFUSCATE=1`**, apuntando al chunk expuesto del dominio:

```js
const obfuscate = mode === 'production' && Boolean(process.env.OBFUSCATE);
// ...
...(obfuscate ? [new ObfuscatorPlugin({ test: /federation_expose_CuentaApp.*\.bundle$/, preset })] : [])
```

En dev no se ofusca: iteración rápida y depurable.

## Presets (los knobs para comparar con vuestra solución)

`tools/obfuscation/presets.cjs` define `light` / `medium` / `aggressive`. Knobs clave:

| Knob | Qué hace | Coste |
|------|----------|-------|
| `stringArray` + `stringArrayEncoding` | mueve cadenas a un array codificado (base64/rc4) | bajo |
| `identifierNamesGenerator` | renombra identificadores (mangled/hex) | bajo |
| `controlFlowFlattening` | convierte el flujo en máquinas de estado | **alto** (CPU + tamaño) |
| `deadCodeInjection` | inserta código basura | alto (tamaño) |
| `splitStrings` / `transformObjectKeys` | trocea cadenas / mueve claves | medio |
| `selfDefending` / `debugProtection` | **DESACTIVADOS** | rompen en Hermes/RN |

`selfDefending` y `debugProtection` usan trucos de browser (`Function.toString`, bucles de `debugger`) que **rompen sobre Hermes**. Van siempre en `false`.

## Trade-offs

- **Tamaño:** con `medium` apenas cambia (string array vs. minify se compensan); con `aggressive` (control-flow + dead code) **crece**.
- **Rendimiento:** el control-flow flattening añade coste de CPU en caliente; mídelo si lo activas.
- **Depurabilidad:** el código ofuscado es ilegible (esa es la idea); en release no shippeas source maps.
- **Lo que NO oculta:** los nombres de **API públicas de librerías** que llamas (p.ej. `getDeviceInfo` de `@demo/native-device`) siguen visibles como accesos a propiedad — la ofuscación protege TU código, no las firmas de terceros.

## Verificación (hecha en esta demo)

`pnpm obfuscate:compare` construye el dominio Cuenta en producción **sin** y **con** ofuscar e inspecciona el chunk expuesto:

```
● LEGIBLE   (__federation_expose_CuentaApp.chunk.bundle, 22.6 KiB)
  Tokens legibles: 8/9  → PIN seguro · Guardar PIN · Verificar · secureStorage · …
● OBFUSCADO (__federation_expose_CuentaApp.chunk.bundle, 20.0 KiB)
  Tokens legibles: 1/9  → getDeviceInfo   (API pública de otra librería)
```

Además se verificó en el **simulador** que el dominio **ofuscado sigue funcionando** (el PIN se crea/verifica con Keychain y la tarjeta de dispositivo muestra datos reales) — la ofuscación oculta el código sin romper la lógica.

## Para el equipo

- La ofuscación en RN/Re.Pack es viable, pero hay que aplicarla al **bundle emitido** (plugin en `processAssets`), no a la fuente (loader), o se rompe la resolución de módulos.
- Es **defensa en profundidad**: combínala con Hermes (capa que de verdad convierte a binario).
- Compara tu solución por los **knobs** de arriba (qué oculta, a qué coste de tamaño/CPU) y por **dónde** actúa en el pipeline (fuente vs. bundle vs. bytecode).

← [08 · Módulo nativo](08-modulo-nativo-turbomodule.md) · Siguiente: [10 · DevTools y debug →](10-devtools-y-debug.md)
