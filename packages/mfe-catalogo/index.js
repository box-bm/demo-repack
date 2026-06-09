/**
 * Entry STANDALONE del dominio Catálogo (desarrollo aislado en su dev-server).
 *
 * Embebido en el super-app, el host consume `Catalogo/CatalogoApp` y provee el
 * NavigationContainer. En standalone debemos proveerlo nosotros, por eso aquí
 * envolvemos el dominio en su propio contenedor de navegación.
 */
import { AppRegistry } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import CatalogoApp from './src/CatalogoApp';

function Standalone() {
  return (
    <NavigationContainer>
      <CatalogoApp />
    </NavigationContainer>
  );
}

AppRegistry.registerComponent('Catalogo', () => Standalone);
