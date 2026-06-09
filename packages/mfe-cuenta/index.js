/**
 * Entry standalone del dominio Cuenta. Embebido, el host consume `Cuenta/CuentaApp`.
 */
import { AppRegistry } from 'react-native';
import CuentaApp from './src/CuentaApp';

AppRegistry.registerComponent('Cuenta', () => CuentaApp);
