/**
 * Presets de javascript-obfuscator, de menos a más agresivo.
 *
 * `selfDefending` y `debugProtection` van DESACTIVADOS a propósito: usan trucos
 * de browser (Function.prototype.toString, bucles de debugger) que rompen sobre
 * Hermes/React Native, que no es un entorno de navegador estándar.
 *
 * `renameGlobals: false` para no tocar identificadores globales del runtime RN.
 *
 * Cuanto más agresivo, más caro en TAMAÑO y RENDIMIENTO (sobre todo el
 * control-flow flattening y el dead code injection). Estos knobs son justo los
 * que conviene comparar contra una solución propia.
 */

const base = {
  compact: true,
  selfDefending: false,
  debugProtection: false,
  renameGlobals: false,
  sourceMap: false,
  target: 'node', // RN/Hermes ~ entorno no-browser; evita asunciones de DOM
};

/** Renombrado de identificadores + string array ligero. Coste mínimo. */
const light = {
  ...base,
  identifierNamesGenerator: 'mangled',
  stringArray: true,
  stringArrayThreshold: 0.5,
  controlFlowFlattening: false,
  deadCodeInjection: false,
};

/** Equilibrado: strings codificadas + control-flow moderado. Default de la demo. */
const medium = {
  ...base,
  identifierNamesGenerator: 'mangled-shuffled',
  stringArray: true,
  stringArrayThreshold: 0.75,
  stringArrayEncoding: ['base64'],
  splitStrings: true,
  splitStringsChunkLength: 8,
  transformObjectKeys: true,
  numbersToExpressions: true,
  simplify: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  deadCodeInjection: false,
};

/** Máxima protección. Mayor coste de tamaño y CPU. */
const aggressive = {
  ...base,
  identifierNamesGenerator: 'hexadecimal',
  stringArray: true,
  stringArrayThreshold: 1,
  stringArrayEncoding: ['rc4'],
  stringArrayWrappersCount: 3,
  stringArrayWrappersType: 'function',
  splitStrings: true,
  splitStringsChunkLength: 5,
  transformObjectKeys: true,
  numbersToExpressions: true,
  simplify: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.9,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.3,
};

module.exports = { light, medium, aggressive };
