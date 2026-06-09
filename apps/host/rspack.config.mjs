import { createRequire } from 'node:module';
import * as Repack from '@callstack/repack';
import { ReanimatedPlugin } from '@callstack/repack-plugin-reanimated';
import rspack from '@rspack/core';
import { makeSharedDeps } from '../../packages/commons/mf-shared.mjs';

// createRequire para leer package.json sin depender de import attributes
// (el cargador de configs de Re.Pack no siempre los soporta).
const require = createRequire(import.meta.url);
const pkg = require('./package.json');

/**
 * Configuración de Rspack para el HOST (la app shell / contenedor).
 *
 * El host es el único que tiene binario nativo. En runtime carga los
 * microfrontends (remotes) declarados abajo a través de Module Federation 2.0.
 *
 * Conceptos clave:
 *  - `remotes`: mapa nombre -> URL del manifiesto MF del remoto. Con MF2 el
 *    runtime descarga `mf-manifest.json`, resuelve los chunks y los carga vía
 *    el ScriptManager de Re.Pack. En dev cada remoto sirve su manifiesto desde
 *    su propio dev-server (Pokedex en :9001).
 *  - `shared`: librerías que host y remotes deben COMPARTIR como una sola
 *    instancia (`singleton`). Si no, tendríamos dos Reacts, dos stores, etc., y
 *    se romperían hooks, navegación y nuestro estado compartido `@demo/shared`.
 *    En el host van `eager: true` (se incluyen en el bundle inicial); en los
 *    remotes van `eager: false` (las toman del host en runtime).
 */
export default Repack.defineRspackConfig((env) => {
  const { mode, context, platform } = env;

  return {
    mode,
    context,
    entry: './index.js',
    resolve: {
      ...Repack.getResolveOptions({ enablePackageExports: true }),
    },
    output: {
      uniqueName: 'demo-host',
    },
    module: {
      rules: [
        // Transpila JS/TS/Flow (incl. node_modules de RN) con babel+swc.
        {
          test: /\.[cm]?[jt]sx?$/,
          use: {
            loader: '@callstack/repack/babel-swc-loader',
            parallel: true,
            options: {},
          },
          type: 'javascript/auto',
        },
        // Carga de assets (imágenes, fuentes...). Inline para simplificar la demo.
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
          // Dominios (departamentos) que monta el shell. Cada uno en su dev-server.
          Catalogo: `Catalogo@http://localhost:9001/${platform}/mf-manifest.json`,
          Equipo: `Equipo@http://localhost:9002/${platform}/mf-manifest.json`,
          Cuenta: `Cuenta@http://localhost:9003/${platform}/mf-manifest.json`,
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: true }),
      }),
      // @react-navigation/elements pide opcionalmente masked-view; lo silenciamos.
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
      // Reanimated 4: defiere la transformación de worklets a babel-swc-loader
      // (el plugin de babel ya está en babel.config.js) y silencia warnings.
      new ReanimatedPlugin({ unstable_disableTransform: true }),
    ],
  };
});
