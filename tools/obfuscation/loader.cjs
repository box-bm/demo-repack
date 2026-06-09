/**
 * ⚠️ ANTI-PATRÓN (se conserva con fines didácticos; NO se usa en la config).
 *
 * Este loader ofusca el código fuente ANTES de que Rspack resuelva los módulos.
 * Problema: javascript-obfuscator convierte `require('react')` en una expresión
 * dinámica `require(decode(...))`, y entonces Rspack ya no puede resolver el
 * módulo estáticamente → "Module not found: Can't resolve 'react'".
 *
 * El enfoque CORRECTO está en `plugin.cjs`: ofuscar el chunk YA EMPAQUETADO
 * (donde los require son `__webpack_require__(123)` numéricos), no la fuente.
 */
const JavaScriptObfuscator = require('javascript-obfuscator');
const presets = require('./presets.cjs');

module.exports = function obfuscateLoader(source) {
  const callback = this.async();
  const { preset = 'medium' } = this.getOptions ? this.getOptions() : {};
  const options = presets[preset] || presets.medium;
  try {
    callback(null, JavaScriptObfuscator.obfuscate(source, options).getObfuscatedCode());
  } catch (error) {
    callback(error);
  }
};
