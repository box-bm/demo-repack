import { createRequire } from 'node:module';
import * as Repack from '@callstack/repack';
import { ReanimatedPlugin } from '@callstack/repack-plugin-reanimated';
import rspack from '@rspack/core';
import { makeSharedDeps } from '../commons/mf-shared.mjs';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

/**
 * Dominio CATÁLOGO (contenedor remoto). Expone `./CatalogoApp`, que es el
 * NEGOCIO COMPLETO: incluye su propia navegación interna (Lista → Detalle). El
 * host lo monta como una pestaña; la navegación dentro del dominio es asunto
 * del propio dominio.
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
      uniqueName: 'demo-catalogo',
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
        name: 'Catalogo',
        filename: 'Catalogo.container.js.bundle',
        dts: false,
        exposes: {
          './CatalogoApp': './src/CatalogoApp.tsx',
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: false }),
      }),
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
      new ReanimatedPlugin({ unstable_disableTransform: true }),
    ],
  };
});
