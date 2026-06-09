/**
 * Navegación INTERNA del dominio Catálogo.
 *
 * Clave de la arquitectura por dominios: el dominio posee su propio flujo
 * (Lista → Detalle). No depende del host para navegar entre SUS pantallas; el
 * host solo orquesta saltos ENTRE dominios. Es un Stack ANIDADO: usa el
 * NavigationContainer que provee el host (no crea uno propio).
 */
import {
  type NativeStackNavigationProp,
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { colors } from '@demo/ui';

import ListaScreen from '../screens/ListaScreen';
import DetalleScreen from '../screens/DetalleScreen';

export type CatalogoParamList = {
  Lista: undefined;
  Detalle: { id: number; name: string };
};

export type CatalogoNavProp = NativeStackNavigationProp<CatalogoParamList>;

const Stack = createNativeStackNavigator<CatalogoParamList>();

export default function CatalogoNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.text },
        headerTintColor: colors.accent,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="Lista"
        component={ListaScreen}
        options={{ title: 'Catálogo' }}
      />
      <Stack.Screen
        name="Detalle"
        component={DetalleScreen}
        options={({ route }) => ({ title: route.params.name })}
      />
    </Stack.Navigator>
  );
}
