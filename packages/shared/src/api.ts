/**
 * Cliente mínimo de PokeAPI (https://pokeapi.co).
 *
 * Vive en `@demo/shared` para que cualquier microfrontend lo consuma sin
 * duplicar lógica de red. Usa `fetch` (disponible en React Native) y no añade
 * dependencias nativas, así que es 100% portable por Module Federation.
 */
import type { PokemonDetail, PokemonListItem, PokemonPage } from './types';

const BASE_URL = 'https://pokeapi.co/api/v2';

/** Extrae el id numérico de una URL de recurso de PokeAPI. */
function idFromUrl(url: string): number {
  const parts = url.split('/').filter(Boolean);
  return Number(parts[parts.length - 1]);
}

/** Sprite "official artwork" a partir del id (URL estable y cacheable). */
export function artworkFor(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

interface RawListResponse {
  results: Array<{ name: string; url: string }>;
}

/** Lista paginada de Pokémon. `limit` por defecto 30. */
export async function fetchPokemonPage(
  offset = 0,
  limit = 30,
): Promise<PokemonPage> {
  const res = await fetch(`${BASE_URL}/pokemon?offset=${offset}&limit=${limit}`);
  if (!res.ok) {
    throw new Error(`PokeAPI listado falló: HTTP ${res.status}`);
  }
  const json = (await res.json()) as RawListResponse;
  const items: PokemonListItem[] = json.results.map((r) => {
    const id = idFromUrl(r.url);
    return { id, name: r.name, artworkUrl: artworkFor(id) };
  });
  const nextOffset = json.results.length < limit ? null : offset + limit;
  return { items, nextOffset };
}

interface RawDetailResponse {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: Array<{ type: { name: string } }>;
  stats: Array<{ base_stat: number; stat: { name: string } }>;
  abilities: Array<{ ability: { name: string } }>;
}

/** Detalle de un Pokémon por nombre o id. */
export async function fetchPokemonDetail(
  nameOrId: string | number,
): Promise<PokemonDetail> {
  const res = await fetch(`${BASE_URL}/pokemon/${nameOrId}`);
  if (!res.ok) {
    throw new Error(`PokeAPI detalle falló: HTTP ${res.status}`);
  }
  const json = (await res.json()) as RawDetailResponse;
  return {
    id: json.id,
    name: json.name,
    artworkUrl: artworkFor(json.id),
    heightDm: json.height,
    weightHg: json.weight,
    types: json.types.map((t) => t.type.name),
    stats: json.stats.map((s) => ({ name: s.stat.name, value: s.base_stat })),
    abilities: json.abilities.map((a) => a.ability.name),
  };
}
