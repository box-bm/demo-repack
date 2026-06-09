/**
 * Tipos del dominio PokeAPI usados por todos los microfrontends.
 * Mantener aquí los tipos compartidos evita que cada MFE redefina su propia
 * versión y se desincronicen los contratos.
 */

/** Resumen de un Pokémon tal como llega del endpoint de listado. */
export interface PokemonListItem {
  /** id numérico (derivado de la URL del recurso). */
  id: number;
  /** nombre en minúsculas, p.ej. "bulbasaur". */
  name: string;
  /** URL del sprite oficial. */
  artworkUrl: string;
}

/** Detalle completo de un Pokémon (subset de campos que usa la demo). */
export interface PokemonDetail extends PokemonListItem {
  heightDm: number; // decímetros
  weightHg: number; // hectogramos
  types: string[];
  stats: PokemonStat[];
  abilities: string[];
}

export interface PokemonStat {
  name: string; // p.ej. "hp", "attack"
  value: number; // 0..255
}

/** Página de resultados del listado. */
export interface PokemonPage {
  items: PokemonListItem[];
  /** offset de la siguiente página, o null si no hay más. */
  nextOffset: number | null;
}
