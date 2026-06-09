/**
 * Pantalla de inicio del host. Es 100% código del host (no remoto). Explica la
 * arquitectura y permite navegar al microfrontend Pokedex.
 *
 * También demuestra la COMUNICACIÓN entrante: el host se suscribe al event bus
 * compartido y reacciona cuando un microfrontend emite `pokemon:selected`.
 */
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { on, colors, spacing, radius, typography } from '@demo/shared';

import type { MainNavProp } from '../navigation/MainNavigator';

export default function HomeScreen() {
  const navigation = useNavigation<MainNavProp>();
  const [lastSelected, setLastSelected] = useState<string | null>(null);

  useEffect(() => {
    // Suscripción al bus compartido (singleton MF). Cuando el microfrontend
    // Pokedex emite este evento, el host —otro bundle— se entera al instante.
    const off = on('pokemon:selected', ({ name }) => {
      setLastSelected(name);
    });
    return off;
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>🧩 Microfrontends con Re.Pack</Text>
      <Text style={styles.body}>
        Esta app <Text style={styles.bold}>host</Text> es un cascarón delgado. La
        pantalla de Pokedex que verás a continuación NO está dentro de este
        bundle: se descarga y ejecuta en runtime desde otro servidor mediante
        Module Federation 2.0.
      </Text>

      <Pressable
        style={styles.cta}
        onPress={() => navigation.navigate('Pokedex')}
      >
        <Text style={styles.ctaText}>Abrir Pokedex →</Text>
      </Pressable>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Comunicación en vivo</Text>
        <Text style={styles.infoBody}>
          Último Pokémon que el microfrontend Pokedex reportó al host vía el
          event bus compartido:
        </Text>
        <Text style={styles.selected}>
          {lastSelected ? `→ ${lastSelected}` : '— (toca alguno en la Pokedex)'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  title: { ...typography.title, color: colors.text },
  body: { ...typography.body, color: colors.textMuted, lineHeight: 22 },
  bold: { color: colors.text, fontWeight: '700' },
  cta: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.heading, color: '#fff' },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  infoTitle: { ...typography.heading, color: colors.accent },
  infoBody: { ...typography.body, color: colors.textMuted },
  selected: { ...typography.heading, color: colors.text },
});
