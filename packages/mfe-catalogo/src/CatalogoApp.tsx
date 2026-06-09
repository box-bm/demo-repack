/**
 * Raíz del dominio CATÁLOGO (módulo que el host consume como
 * `import('Catalogo/CatalogoApp')`).
 *
 * Solo renderiza su navegación interna. NO incluye NavigationContainer: usa el
 * del host. Así el dominio es autónomo en su flujo pero convive en el shell.
 */
import CatalogoNavigator from './navigation/CatalogoNavigator';

export default function CatalogoApp() {
  return <CatalogoNavigator />;
}
