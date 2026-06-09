/**
 * Estado TRANSVERSAL de "mi equipo" (los Pokémon que el usuario guarda).
 *
 * ¿Por qué vive en commons y no en el dominio Equipo? Porque es estado que
 * VARIOS dominios leen: Catálogo pinta la estrella "en equipo", Equipo lo
 * gestiona, Cuenta muestra el conteo. Cuando un estado es cross-domain, su
 * contrato vive en la plataforma compartida (singleton MF) y los dominios lo
 * consumen. El dominio Equipo es su "dueño" funcional (la UI de gestión).
 *
 * Se auto-persiste con el servicio de storage de commons (que el host respalda
 * con AsyncStorage). Así, marcar un Pokémon en Catálogo sobrevive a reinicios.
 */
import { create } from 'zustand';
import { emit } from './bus';
import { localStorage } from './storage';
import type { PokemonListItem } from './types';

const STORAGE_KEY = '@demo/team';

interface TeamState {
  team: Record<number, PokemonListItem>;
  hydrated: boolean;
  isInTeam: (id: number) => boolean;
  toggle: (item: PokemonListItem) => void;
  /** Carga el equipo persistido (lo llama el host/Equipo al arrancar). */
  hydrate: () => Promise<void>;
}

export const useTeamStore = create<TeamState>((set, get) => ({
  team: {},
  hydrated: false,

  isInTeam: (id) => Boolean(get().team[id]),

  toggle: (item) => {
    const next = { ...get().team };
    if (next[item.id]) delete next[item.id];
    else next[item.id] = item;
    set({ team: next });
    emit('team:changed', { count: Object.keys(next).length });
    void persist(next);
  },

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const raw = await localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const items = JSON.parse(raw) as PokemonListItem[];
        const team: Record<number, PokemonListItem> = {};
        for (const it of items) team[it.id] = it;
        set({ team, hydrated: true });
        emit('team:changed', { count: items.length });
        return;
      }
    } catch (e) {
      console.error('[commons/team] error hidratando', e);
    }
    set({ hydrated: true });
  },
}));

async function persist(team: Record<number, PokemonListItem>): Promise<void> {
  try {
    await localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.values(team)));
  } catch (e) {
    console.error('[commons/team] error persistiendo', e);
  }
}

/** Selector: equipo como array. */
export function selectTeamList(state: TeamState): PokemonListItem[] {
  return Object.values(state.team);
}
