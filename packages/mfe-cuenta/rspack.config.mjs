import { createRequire } from 'node:module';
import * as Repack from '@callstack/repack';
import rspack from '@rspack/core';
import { makeSharedDeps } from '../commons/mf-shared.mjs';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

/**
 * Dominio CUENTA (contenedor remoto). Expone `./CuentaApp`.
 * Lee la sesión y el conteo de equipo de @demo/commons.
 */
export default Repack.defineRspackConfig((env) => {
  const { mode, context } = env;

  return {
    mode,
    context,
    entry: './index.js',
    resolve: {
      ...Repack.getResolveOptions({ enablePackageExports: true }),
    },
    output: {
      uniqueName: 'demo-cuenta',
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
        name: 'Cuenta',
        filename: 'Cuenta.container.js.bundle',
        dts: false,
        exposes: {
          './CuentaApp': './src/CuentaApp.tsx',
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: false }),
      }),
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
    ],
  };
});
