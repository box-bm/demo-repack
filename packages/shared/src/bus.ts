/**
 * Event bus tipado para comunicación entre microfrontends (patrón #1).
 *
 * Por qué un singleton: este módulo se declara `singleton: true` en la config
 * de Module Federation de TODOS los contenedores (host + remotes). Eso garantiza
 * que, aunque el código viva en bundles distintos cargados en runtime, exista
 * UNA sola instancia del emitter en memoria. Si no fuese singleton, cada MFE
 * tendría su propio emitter aislado y los eventos no cruzarían fronteras.
 *
 * Cuándo usar el bus (eventos efímeros, fire-and-forget) vs. el store
 * (`./store`, estado persistente y reactivo): ver docs/04-comunicacion-entre-mfes.md.
 */
import mitt, { type Emitter } from 'mitt';

/** Contrato de eventos que cruzan entre microfrontends. */
export type AppEvents = {
  /** El usuario seleccionó un Pokémon en la lista (Pokedex). */
  'pokemon:selected': { id: number; name: string };
  /** Un MFE pide al host navegar a una ruta lógica. */
  'navigate:request': { screen: 'Detail' | 'Favorites'; params?: Record<string, unknown> };
  /** Notificación visual transversal (toast). */
  'toast:show': { message: string; kind?: 'info' | 'success' | 'error' };
  /** Cambió el set de favoritos (lo emite quien escribe en el store). */
  'favorites:changed': { count: number };
};

export type AppEmitter = Emitter<AppEvents>;

/**
 * Instancia única del bus. En módulo MF singleton, el primer contenedor que lo
 * carga "gana" y los demás reciben esta misma referencia.
 */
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
