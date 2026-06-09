/**
 * Gestor de PIN con ALMACENAMIENTO SEGURO.
 *
 * Usa `secureStorage` de @demo/commons (contrato), que el host respalda con
 * Keychain. El dominio Cuenta no sabe nada de Keychain: solo set/get/remove
 * sobre un contrato. Contrasta con el equipo, que usa `localStorage`
 * (AsyncStorage, no cifrado).
 */
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { emit, secureStorage } from '@demo/commons';
import { colors, radius, spacing, typography } from '@demo/ui';

const PIN_KEY = 'pin';

type Status = 'loading' | 'no-pin' | 'has-pin';

export function PinManager() {
  const [status, setStatus] = useState<Status>('loading');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Al montar, consultamos el almacén seguro para saber si ya hay PIN.
  useEffect(() => {
    let alive = true;
    secureStorage
      .getItem(PIN_KEY)
      .then((pin) => alive && setStatus(pin ? 'has-pin' : 'no-pin'))
      .catch(() => alive && setStatus('no-pin'));
    return () => {
      alive = false;
    };
  }, []);

  const createPin = async () => {
    if (input.length < 4) {
      setFeedback('El PIN debe tener 4 dígitos');
      return;
    }
    await secureStorage.setItem(PIN_KEY, input);
    setInput('');
    setFeedback(null);
    setStatus('has-pin');
    emit('toast:show', { message: 'PIN guardado de forma segura', kind: 'success' });
  };

  const verifyPin = async () => {
    const stored = await secureStorage.getItem(PIN_KEY);
    setInput('');
    setFeedback(stored === input ? '✓ PIN correcto' : '✗ PIN incorrecto');
  };

  const removePin = async () => {
    await secureStorage.removeItem(PIN_KEY);
    setInput('');
    setFeedback(null);
    setStatus('no-pin');
    emit('toast:show', { message: 'PIN eliminado', kind: 'info' });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>🔐 PIN seguro (Keychain)</Text>

      {status === 'loading' ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <>
          <Text style={styles.subtitle}>
            {status === 'has-pin'
              ? 'Tienes un PIN guardado de forma cifrada. Verifícalo o elimínalo.'
              : 'Crea un PIN de 4 dígitos. Se guardará cifrado en el Keychain.'}
          </Text>

          <TextInput
            style={styles.input}
            value={input}
            onChangeText={(t) => {
              setInput(t.replace(/[^0-9]/g, '').slice(0, 4));
              setFeedback(null);
            }}
            placeholder="• • • •"
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={4}
          />

          {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

          {status === 'no-pin' ? (
            <Pressable style={styles.btn} onPress={createPin}>
              <Text style={styles.btnText}>Guardar PIN</Text>
            </Pressable>
          ) : (
            <View style={styles.row}>
              <Pressable style={[styles.btn, styles.flex]} onPress={verifyPin}>
                <Text style={styles.btnText}>Verificar</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, styles.flex, styles.danger]}
                onPress={removePin}
              >
                <Text style={styles.btnText}>Eliminar</Text>
              </Pressable>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { ...typography.heading, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textMuted, lineHeight: 18 },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 22,
    letterSpacing: 8,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  feedback: { ...typography.body, color: colors.accent, textAlign: 'center' },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  btn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  danger: { backgroundColor: colors.surfaceAlt },
  btnText: { ...typography.body, color: '#fff', fontWeight: '700' },
});
