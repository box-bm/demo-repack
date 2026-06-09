/**
 * Raíz del dominio CUENTA. Perfil del usuario + ajustes.
 *
 * Lee/escribe la SESIÓN (commons) y lee el conteo de EQUIPO (commons). Muestra
 * cómo un dominio "Cuenta" consume estado transversal que otros dominios
 * producen. El PIN con almacenamiento SEGURO (Keychain) se añade en el
 * siguiente paso (requiere recompilar el binario).
 */
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  selectTeamList,
  useSessionStore,
  useTeamStore,
  type User,
} from '@demo/commons';
import { Screen, colors, radius, spacing, typography } from '@demo/ui';

const TIERS: User['tier'][] = ['novato', 'entrenador', 'maestro'];

export default function CuentaApp() {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const teamCount = useTeamStore((s) => selectTeamList(s).length);

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user.name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Nombre</Text>
          <TextInput
            style={styles.input}
            value={user.name}
            onChangeText={(name) => setUser({ name })}
            placeholder="Tu nombre"
            placeholderTextColor={colors.textMuted}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Nivel</Text>
          <View style={styles.tierRow}>
            {TIERS.map((t) => (
              <Text
                key={t}
                onPress={() => setUser({ tier: t })}
                style={[styles.tier, user.tier === t && styles.tierActive]}
              >
                {t}
              </Text>
            ))}
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>{teamCount}</Text>
          <Text style={styles.statLabel}>Pokémon en tu equipo</Text>
        </View>

        <View style={styles.note}>
          <Text style={styles.noteTitle}>🔐 PIN seguro</Text>
          <Text style={styles.noteBody}>
            Próximo paso: guardar un PIN con almacenamiento seguro (Keychain),
            usando el servicio `secureStorage` de @demo/commons que el host
            respaldará con el módulo nativo.
          </Text>
        </View>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg, gap: spacing.lg },
  avatar: {
    alignSelf: 'center',
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 40, fontWeight: '800', color: '#fff' },
  field: { gap: spacing.xs },
  label: { ...typography.caption, color: colors.textMuted },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tierRow: { flexDirection: 'row', gap: spacing.sm },
  tier: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'capitalize',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  tierActive: { color: '#1a1a1a', backgroundColor: colors.accent },
  statCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { ...typography.title, color: colors.accent },
  statLabel: { ...typography.caption, color: colors.textMuted },
  note: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  noteTitle: { ...typography.body, color: colors.text, fontWeight: '700' },
  noteBody: { ...typography.caption, color: colors.textMuted, lineHeight: 18 },
});
