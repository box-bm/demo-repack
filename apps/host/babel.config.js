module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Reanimated 4 transforma las funciones "worklet" mediante este plugin.
  // Debe ir en babel.config de TODO contenedor que use Reanimated.
  plugins: ['react-native-worklets/plugin'],
};
