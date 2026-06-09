import { createRequire } from 'node:module';
import * as Repack from '@callstack/repack';
import rspack from '@rspack/core';
import { makeSharedDeps } from '../shared/mf-shared.mjs';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

/**
 * Configuración de Rspack para el microfrontend POKEDEX (un contenedor REMOTO).
 *
 * Diferencias clave respecto al host:
 *  - No tiene `remotes` (no consume a otros); tiene `exposes` (publica módulos).
 *  - `exposes['./PokedexApp']` es el componente que el host importará como
 *    `import('Pokedex/PokedexApp')`.
 *  - Sus `shared` van `eager: false`: NO incluye React/RN en su bundle; los toma
 *    en runtime de la instancia singleton que ya cargó el host.
 *  - Genera un `mf-manifest.json` que el host descarga para saber qué cargar.
 */
export default Repack.defineRspackConfig((env) => {
  const { mode, context, platform } = env;

  return {
    mode,
    context,
    // Entry usado al ejecutar el remoto en modo standalone (dev aislado).
    entry: './index.js',
    resolve: {
      ...Repack.getResolveOptions({ enablePackageExports: true }),
    },
    output: {
      uniqueName: 'demo-pokedex',
    },
    module: {
      rules: [
        {
          test: /\.[cm]?[jt]sx?$/,
          use: {
            loader: '@callstack/repack/babel-swc-loader',
            parallel: true,
            options: {},
          },
          type: 'javascript/auto',
        },
        ...Repack.getAssetTransformRules({ inline: true, maxInlineSize: 256 * 1024 }),
      ],
    },
    plugins: [
      new Repack.RepackPlugin(),
      new Repack.plugins.ModuleFederationPluginV2({
        name: 'Pokedex',
        filename: 'Pokedex.container.js.bundle',
        dts: false,
        exposes: {
          './PokedexApp': './src/PokedexApp.tsx',
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: false }),
      }),
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
    ],
  };
});
