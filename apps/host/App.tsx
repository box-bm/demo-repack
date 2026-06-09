/**
 * Raíz del HOST (shell del super-app): área segura, contenedor de navegación y
 * la barra de pestañas de dominios.
 *
 * Orquestación INTER-DOMINIO: el host mantiene la referencia de navegación y
 * escucha `domain:navigate`. Cuando un dominio pide "llévame a otro
 * departamento" (p.ej. Equipo → "Explorar catálogo"), el shell cambia de
 * pestaña. Los dominios no se conocen entre sí: pasan por el bus + el host.
 */
import { useEffect } from 'react';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { on } from '@demo/commons';
import { colors } from '@demo/ui';

import TabNavigator, { type TabParamList } from './src/navigation/TabNavigator';

export const navigationRef = createNavigationContainerRef<TabParamList>();

function App(): React.JSX.Element {
  useEffect(() => {
    const off = on('domain:navigate', ({ tab }) => {
      if (navigationRef.isReady()) {
        navigationRef.navigate(tab);
      }
    });
    return off;
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <NavigationContainer ref={navigationRef}>
        <TabNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
