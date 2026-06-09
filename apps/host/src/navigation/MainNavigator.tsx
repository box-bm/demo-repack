/**
 * Navegador principal del host. Define las rutas del cascarón. La ruta
 * "Pokedex" monta un microfrontend remoto (ver PokedexScreen).
 */
import {
  type NativeStackNavigationProp,
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import { colors } from '@demo/shared';

import DetailScreen from '../screens/DetailScreen';
import HomeScreen from '../screens/HomeScreen';
import PokedexScreen from '../screens/PokedexScreen';

export type MainStackParamList = {
  Home: undefined;
  Pokedex: undefined;
  Detail: undefined;
};

export type MainNavProp = NativeStackNavigationProp<MainStackParamList>;

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainNavigator() {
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
        name="Home"
        component={HomeScreen}
        options={{ title: 'Demo Re.Pack · Host' }}
      />
      <Stack.Screen
        name="Pokedex"
        component={PokedexScreen}
        options={{ title: 'Pokedex (microfrontend)' }}
      />
      <Stack.Screen
        name="Detail"
        component={DetailScreen}
        options={{ title: 'Detalle (microfrontend)' }}
      />
    </Stack.Navigator>
  );
}
