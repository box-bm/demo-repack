/**
 * Igual que el host: enrutamos los comandos de bundling a Re.Pack. Aunque este
 * paquete no tiene proyecto nativo (es solo JS), usa el CLI de React Native +
 * Re.Pack para levantar su dev-server y producir su contenedor remoto.
 */
module.exports = {
  commands: require('@callstack/repack/commands/rspack'),
};
