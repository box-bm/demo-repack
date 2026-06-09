/**
 * Entry STANDALONE del microfrontend Pokedex.
 *
 * Cuando el host consume `Pokedex/PokedexApp`, este index.js NO se usa: el host
 * importa directamente el módulo expuesto. Este entry sirve para desarrollar el
 * microfrontend de forma AISLADA en su propio dev-server.
 */
import { AppRegistry } from 'react-native';
import PokedexApp from './src/PokedexApp';

AppRegistry.registerComponent('Pokedex', () => PokedexApp);
