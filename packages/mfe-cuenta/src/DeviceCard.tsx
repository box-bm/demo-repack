/**
 * Tarjeta "Dispositivo" — consume el MÓDULO NATIVO propio (@demo/native-device).
 *
 * El dominio Cuenta (bundle remoto, solo JS) llama a un TurboModule cuyo código
 * NATIVO está compilado en el host. Es el mismo principio de toda la demo: lo
 * nativo vive en el binario; los dominios consumen su interfaz JS.
 *
 * Si se ejecuta el dominio en standalone (sin el host), el módulo no está
 * registrado y `getDeviceInfo()` lanza: lo degradamos con gracia.
 */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getDeviceInfo, type DeviceInfo } from '@demo/native-device';
import { colors, radius, spacing, typography } from '@demo/ui';

export function DeviceCard() {
  const result = useMemo<DeviceInfo | null>(() => {
    try {
      return getDeviceInfo();
    } catch {
      return null;
    }
  }, []);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>📱 Dispositivo (módulo nativo)</Text>

      {result === null ? (
        <Text style={styles.fallback}>
          Módulo nativo no disponible. Ejecuta el dominio dentro del host.
        </Text>
      ) : (
        <View style={styles.grid}>
          <Row label="Nombre" value={result.deviceName} />
          <Row label="Sistema" value={`${result.systemName} ${result.systemVersion}`} />
          <Row label="Modelo" value={result.modelId} />
          <Row label="Emulador" value={result.isEmulator ? 'Sí' : 'No'} />
          <Row label="Uptime" value={`${Math.round(result.uptimeSeconds)} s`} />
        </View>
      )}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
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
  fallback: { ...typography.caption, color: colors.textMuted },
  grid: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  label: { ...typography.caption, color: colors.textMuted },
  value: { ...typography.caption, color: colors.text, flexShrink: 1, textAlign: 'right' },
});
