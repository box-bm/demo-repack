/**
 * Event bus tipado para comunicación ENTRE DOMINIOS (departamentos).
 *
 * En una arquitectura por dominios, un MFE no llama a otro directamente: emite
 * un evento y el host (o el dominio interesado) reacciona. Esto mantiene a los
 * departamentos desacoplados — el squad de Catálogo no necesita conocer al de
 * Equipo para "mandar" al usuario allí.
 *
 * Singleton de Module Federation: una sola instancia para todos los contenedores.
 */
import mitt, { type Emitter } from 'mitt';

/** Pestañas/departamentos del shell. El contrato de navegación inter-dominio. */
export type DomainTab = 'Catalogo' | 'Equipo' | 'Cuenta';

/** Eventos que cruzan entre dominios. */
export type AppEvents = {
  /** Un dominio pide al shell cambiar de departamento (pestaña). */
  'domain:navigate': { tab: DomainTab };
  /** Cambió el equipo del usuario (lo emite quien escribe el team slice). */
  'team:changed': { count: number };
  /** Notificación visual transversal. */
  'toast:show': { message: string; kind?: 'info' | 'success' | 'error' };
};

export type AppEmitter = Emitter<AppEvents>;

/** Instancia única del bus. */
export const bus: AppEmitter = mitt<AppEvents>();

/** Azúcar tipado para emitir. */
export function emit<K extends keyof AppEvents>(type: K, payload: AppEvents[K]): void {
  bus.emit(type, payload);
}

/** Azúcar tipado para suscribirse; devuelve función de limpieza. */
export function on<K extends keyof AppEvents>(
  type: K,
  handler: (payload: AppEvents[K]) => void,
): () => void {
  bus.on(type, handler);
  return () => bus.off(type, handler);
}
