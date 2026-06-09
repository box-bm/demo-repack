/**
 * Plugin de Rspack que ofusca los ASSETS YA EMPAQUETADOS de un dominio.
 *
 * ¿Por qué un plugin y no un loader? Un loader ofuscaría el código ANTES de que
 * Rspack resuelva los módulos, convirtiendo `require('react')` en una expresión
 * dinámica `require(decode(...))` que el bundler ya no puede resolver
 * estáticamente ("Module not found: react"). En cambio, en `processAssets` el
 * bundle ya está resuelto: los `require` son `__webpack_require__(123)` con ids
 * numéricos, así que ofuscar el texto final NO rompe la resolución de módulos.
 *
 * Se ejecuta DESPUÉS de la minificación (terser) y solo sobre los chunks que
 * pasan el filtro `test` (el código propio del dominio).
 */
const JavaScriptObfuscator = require('javascript-obfuscator');
const presets = require('./presets.cjs');

const PLUGIN = 'DemoObfuscatorPlugin';

class ObfuscatorPlugin {
  /** @param {{ test: RegExp, preset?: string }} options */
  constructor(options) {
    this.test = options.test;
    this.preset = options.preset || 'medium';
  }

  apply(compiler) {
    const { Compilation, sources } = compiler.webpack;
    const options = presets[this.preset] || presets.medium;

    compiler.hooks.compilation.tap(PLUGIN, (compilation) => {
      compilation.hooks.processAssets.tap(
        {
          name: PLUGIN,
          // Después de optimizar tamaño (minify) → ofuscamos el output final.
          stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_TRANSFER,
        },
        (assets) => {
          for (const name of Object.keys(assets)) {
            if (!this.test.test(name)) continue;
            const code = assets[name].source().toString();
            const obfuscated = JavaScriptObfuscator.obfuscate(code, options).getObfuscatedCode();
            compilation.updateAsset(name, new sources.RawSource(obfuscated));
          }
        },
      );
    });
  }
}

module.exports = { ObfuscatorPlugin };
