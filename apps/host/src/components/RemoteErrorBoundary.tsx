/**
 * Error boundary específico para microfrontends.
 *
 * Cargar un remoto puede fallar por motivos que un monolito no tiene: el
 * dev-server del MFE está caído, la red falla, una versión incompatible, etc.
 * En microfrontends SIEMPRE hay que envolver la carga remota en un boundary
 * para degradar con gracia en vez de tumbar toda la app.
 */
import { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, radius, typography } from '@demo/ui';

interface Props {
  children: ReactNode;
  /** Nombre del microfrontend, para el mensaje de error. */
  name: string;
  /** Permite reintentar (remonta los children). */
  onRetry?: () => void;
}

interface State {
  error: Error | null;
}

export class RemoteErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(`[RemoteErrorBoundary] fallo cargando "${this.props.name}":`, error);
  }

  handleRetry = () => {
    this.setState({ error: null });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.error) {
      return (
        <View style={styles.container}>
          <Text style={styles.emoji}>📡💥</Text>
          <Text style={styles.title}>No se pudo cargar “{this.props.name}”</Text>
          <Text style={styles.detail}>{this.state.error.message}</Text>
          <Text style={styles.hint}>
            ¿Está levantado el dev-server de este dominio?{'\n'}
            Ejecuta su <Text style={styles.code}>pnpm dev:*</Text> correspondiente.
          </Text>
          <Pressable style={styles.retry} onPress={this.handleRetry}>
            <Text style={styles.retryText}>Reintentar</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  emoji: { fontSize: 48 },
  title: { ...typography.heading, color: colors.text, textAlign: 'center' },
  detail: { ...typography.caption, color: colors.error, textAlign: 'center' },
  hint: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  code: { color: colors.accent, fontWeight: '700' },
  retry: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  retryText: { ...typography.body, color: '#fff', fontWeight: '700' },
});
