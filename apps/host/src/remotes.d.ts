/**
 * Declaraciones de tipos para los DOMINIOS remotos.
 *
 * Como `import('Catalogo/CatalogoApp')` se resuelve en runtime (no es un archivo
 * en disco), TypeScript no sabe su tipo. Declaramos aquí el contrato del módulo
 * raíz que expone cada dominio.
 */
declare module 'Catalogo/CatalogoApp' {
  import type { ComponentType } from 'react';
  const CatalogoApp: ComponentType;
  export default CatalogoApp;
}

declare module 'Equipo/EquipoApp' {
  import type { ComponentType } from 'react';
  const EquipoApp: ComponentType;
  export default EquipoApp;
}

declare module 'Cuenta/CuentaApp' {
  import type { ComponentType } from 'react';
  const CuentaApp: ComponentType;
  export default CuentaApp;
}
