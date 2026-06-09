module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Necesario porque este MFE usa Reanimated (worklets).
  plugins: ['react-native-worklets/plugin'],
};
