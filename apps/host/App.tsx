/**
 * Raíz del HOST: área segura, contenedor de navegación y navegador principal.
 *
 * Comunicación entre MFEs (orquestación de navegación): el host mantiene una
 * referencia al navegador y se suscribe al event bus compartido. Cuando CUALQUIER
 * microfrontend emite `pokemon:selected` (lo hace Pokedex al tocar una tarjeta),
 * el host navega a la pantalla Detail —que a su vez monta otro microfrontend—.
 * Así un MFE dispara la navegación sin conocer al otro: solo emite un evento.
 */
import { useEffect } from 'react';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { on, colors } from '@demo/shared';

import MainNavigator, {
  type MainStackParamList,
} from './src/navigation/MainNavigator';

export const navigationRef = createNavigationContainerRef<MainStackParamList>();

function App(): React.JSX.Element {
  useEffect(() => {
    // Listener global de navegación dirigida por eventos.
    const off = on('pokemon:selected', () => {
      if (navigationRef.isReady()) {
        navigationRef.navigate('Detail');
      }
    });
    return off;
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <NavigationContainer ref={navigationRef}>
        <MainNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
