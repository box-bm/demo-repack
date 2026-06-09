/**
 * Entry standalone del dominio Equipo (desarrollo aislado).
 * Embebido, el host consume `Equipo/EquipoApp`.
 */
import { AppRegistry } from 'react-native';
import EquipoApp from './src/EquipoApp';

AppRegistry.registerComponent('Equipo', () => EquipoApp);
