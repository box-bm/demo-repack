/**
 * Entry standalone del MFE Detail (desarrollo aislado en su propio dev-server).
 * Embebido, el host consume directamente `Detail/DetailApp`.
 */
import { AppRegistry } from 'react-native';
import DetailApp from './src/DetailApp';

AppRegistry.registerComponent('Detail', () => DetailApp);
