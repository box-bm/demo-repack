import { createRequire } from 'node:module';
import * as Repack from '@callstack/repack';
import { ReanimatedPlugin } from '@callstack/repack-plugin-reanimated';
import rspack from '@rspack/core';
import { makeSharedDeps } from '../shared/mf-shared.mjs';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

/**
 * Config del microfrontend DETAIL (contenedor remoto, con Reanimated).
 *
 * Igual que Pokedex pero además:
 *  - Comparte `react-native-reanimated` y `react-native-worklets` como singletons
 *    (eager:false): el runtime nativo de Reanimated lo provee el HOST; este MFE
 *    solo aporta sus worklets (transformados por el plugin de babel).
 *  - Usa ReanimatedPlugin para que la transformación de worklets la haga
 *    babel-swc-loader (ver babel.config.js) sin reglas redundantes.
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
      uniqueName: 'demo-detail',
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
        name: 'Detail',
        filename: 'Detail.container.js.bundle',
        dts: false,
        exposes: {
          './DetailApp': './src/DetailApp.tsx',
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: false }),
      }),
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
      new ReanimatedPlugin({ unstable_disableTransform: true }),
    ],
  };
});
