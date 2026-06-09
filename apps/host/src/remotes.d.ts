/**
 * Declaraciones de tipos para los microfrontends remotos.
 *
 * Como `import('Pokedex/PokedexApp')` se resuelve en runtime (no es un archivo
 * en disco), TypeScript no sabe su tipo. Aquí declaramos el contrato del
 * módulo expuesto. En una configuración avanzada, Module Federation puede
 * generar estos .d.ts automáticamente (opción `dts: true`), pero declararlos a
 * mano deja el contrato explícito y versionable.
 */
declare module 'Pokedex/PokedexApp' {
  import type { ComponentType } from 'react';
  const PokedexApp: ComponentType;
  export default PokedexApp;
}

declare module 'Detail/DetailApp' {
  import type { ComponentType } from 'react';
  const DetailApp: ComponentType;
  export default DetailApp;
}
