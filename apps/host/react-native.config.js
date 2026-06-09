/**
 * Re.Pack reemplaza el bundler por defecto (Metro) por sus propios comandos
 * basados en Rspack. Esta línea es lo que hace que `react-native start` y
 * `react-native bundle` usen Re.Pack + Module Federation en lugar de Metro.
 */
module.exports = {
  commands: require('@callstack/repack/commands/rspack'),
};
