/**
 * Store global compartido entre microfrontends (patrón #2).
 *
 * Igual que el bus, se declara `singleton` en Module Federation: todos los MFE
 * usan el MISMO store, así que cuando Pokedex marca un favorito, Favorites
 * (otro bundle, cargado por separado) re-renderiza al instante.
 *
 * La persistencia (AsyncStorage / Keychain) NO se hace aquí porque implicaría
 * dependencias nativas en `shared`. En su lugar, el MFE de favoritos (que sí
 * tiene acceso a los módulos nativos linkeados en el host) hidrata e
 * sincroniza este store. Ver docs/06-storage-local-y-seguro.md.
 */
import { create } from 'zustand';
import { emit } from './bus';
import type { PokemonListItem } from './types';

interface AppState {
  /** Mapa id -> Pokémon favorito. */
  favorites: Record<number, PokemonListItem>;
  /** Último Pokémon seleccionado (para que el host sepa qué mostrar). */
  selected: PokemonListItem | null;

  isFavorite: (id: number) => boolean;
  toggleFavorite: (item: PokemonListItem) => void;
  setSelected: (item: PokemonListItem | null) => void;
  /** Reemplaza todos los favoritos (usado al hidratar desde storage). */
  hydrateFavorites: (items: PokemonListItem[]) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  favorites: {},
  selected: null,

  isFavorite: (id) => Boolean(get().favorites[id]),

  toggleFavorite: (item) =>
    set((state) => {
      const next = { ...state.favorites };
      if (next[item.id]) {
        delete next[item.id];
      } else {
        next[item.id] = item;
      }
      emit('favorites:changed', { count: Object.keys(next).length });
      return { favorites: next };
    }),

  setSelected: (item) => set({ selected: item }),

  hydrateFavorites: (items) =>
    set(() => {
      const favorites: Record<number, PokemonListItem> = {};
      for (const it of items) {
        favorites[it.id] = it;
      }
      return { favorites };
    }),
}));

/** Selector helper: lista de favoritos como array. */
export function selectFavoritesList(state: AppState): PokemonListItem[] {
  return Object.values(state.favorites);
}
