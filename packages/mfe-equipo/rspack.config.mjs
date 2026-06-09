import { createRequire } from 'node:module';
import * as Repack from '@callstack/repack';
import rspack from '@rspack/core';
import { makeSharedDeps } from '../commons/mf-shared.mjs';

const require = createRequire(import.meta.url);
const pkg = require('./package.json');

/**
 * Dominio EQUIPO (contenedor remoto). Expone `./EquipoApp`.
 * Gestiona "mi equipo" leyendo/escribiendo el team slice de @demo/commons, que
 * se persiste con el servicio de storage (respaldado por AsyncStorage en host).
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
      uniqueName: 'demo-equipo',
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
        name: 'Equipo',
        filename: 'Equipo.container.js.bundle',
        dts: false,
        exposes: {
          './EquipoApp': './src/EquipoApp.tsx',
        },
        shared: makeSharedDeps(pkg.dependencies, { eager: false }),
      }),
      new rspack.IgnorePlugin({ resourceRegExp: /^@react-native-masked-view/ }),
    ],
  };
});
