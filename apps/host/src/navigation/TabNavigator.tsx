/**
 * Shell del super-app: una barra de pestañas donde cada pestaña es un DOMINIO
 * (departamento) montado como microfrontend remoto.
 *
 * El host NO conoce las pantallas internas de cada dominio: solo monta su raíz.
 * `headerShown: false` porque cada dominio trae su propia cabecera/navegación.
 */
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import type { DomainTab } from '@demo/commons';
import { colors } from '@demo/ui';

import { CatalogoTab, CuentaTab, EquipoTab } from '../domains';

export type TabParamList = Record<DomainTab, undefined>;

const Tab = createBottomTabNavigator<TabParamList>();

const icon = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tab.Screen
        name="Catalogo"
        component={CatalogoTab}
        options={{ title: 'Catálogo', tabBarIcon: icon('🔍') }}
      />
      <Tab.Screen
        name="Equipo"
        component={EquipoTab}
        options={{ title: 'Mi equipo', tabBarIcon: icon('🎒') }}
      />
      <Tab.Screen
        name="Cuenta"
        component={CuentaTab}
        options={{ title: 'Cuenta', tabBarIcon: icon('👤') }}
      />
    </Tab.Navigator>
  );
}
