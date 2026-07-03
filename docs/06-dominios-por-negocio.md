# 06 · Microfrontends por dominio de negocio (el modelo)

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · **06 Dominios por negocio** · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

> Este es el capítulo conceptual más importante. Explica POR QUÉ partimos la app
> como la partimos. Los capítulos [01–05](00-intro.md) enseñan la mecánica de
> Module Federation y Reanimated; aquí está la arquitectura que la usa.

## Horizontal vs. vertical: el error común

Hay dos formas de "partir" una app en microfrontends:

- **Horizontal (por capa técnica / pantalla):** un MFE para "la lista", otro para "el detalle", otro para "el formulario". Esto **no** es lo que buscamos: son piezas de un mismo negocio, y obligan a coordinar a varios equipos para una sola feature.
- **Vertical (por dominio de negocio):** un MFE para "Créditos", otro para "Onboarding", otro para "Cuenta". Cada uno es un **negocio completo** (todas sus pantallas, su navegación, su lógica) que **un squad** construye y despliega de punta a punta.

La analogía: en Spotify, "Música", "Búsqueda", "Cuenta" y "Suscripciones" son **departamentos enteros**, no pantallas sueltas. Cada departamento es dueño de su negocio y todos conviven en la misma app.

> Regla práctica: **la frontera de un MFE es una capacidad de negocio, no una pantalla ni una capa.** Si dos pantallas pertenecen al mismo negocio (lista y detalle de catálogo), van en el **mismo** dominio.

## El mapa de esta demo

| Dominio (squad) | MFE | Qué posee | Puerto |
|-----------------|-----|-----------|--------|
| Catálogo | `mfe-catalogo` | explorar: Lista → Detalle (nav interna), Reanimated | 9001 |
| Equipo (Colección) | `mfe-equipo` | "mi equipo", persistido localmente | 9002 |
| Cuenta | `mfe-cuenta` | perfil, sesión (+ PIN seguro) | 9003 |

Cada uno expone un **único componente raíz** (`Catalogo/CatalogoApp`, etc.) que el host monta como una **pestaña**.

## El host es un SHELL, no una pantalla

En el modelo por dominios, el host **deja de tener pantallas de negocio**. Su trabajo es de plataforma:

- Montar la **barra de pestañas** (`apps/host/src/navigation/TabNavigator.tsx`): cada pestaña carga un dominio remoto con `import('Dominio/DominioApp')`, envuelto en Suspense + ErrorBoundary (`apps/host/src/domains.tsx`).
- Proveer servicios de nivel app: sesión, **inyección del storage nativo** en commons (`apps/host/index.js`), y el ScriptManager de Re.Pack.
- Orquestar la navegación **entre** dominios (ver abajo).

`headerShown: false` en las pestañas: cada dominio trae su propia cabecera/navegación.

## Dos niveles de navegación

```
Navegación INTRA-dominio  → la posee el dominio  (Catálogo: Lista → Detalle)
Navegación INTER-dominio  → la orquesta el host  (Equipo → "Explorar catálogo")
```

- **Intra-dominio:** `mfe-catalogo` tiene su propio `Stack.Navigator` ANIDADO (sin crear un `NavigationContainer`: usa el del host). El squad de Catálogo decide su flujo sin tocar al host.
- **Inter-dominio:** un dominio NO navega directamente a otro. Emite un evento y el shell decide. Ejemplo real en la demo: en Equipo, el botón "Explorar catálogo" hace `emit('domain:navigate', { tab: 'Catalogo' })`; el host lo escucha (`apps/host/App.tsx`) y cambia de pestaña. Desacople total: Equipo no conoce a Catálogo.

## Los "commons": uno o varios paquetes compartidos

Lo transversal vive en paquetes compartidos, declarados **singleton** en Module Federation (una sola instancia para todos los dominios). Aquí hay **dos**, a propósito:

- **`@demo/commons`** — la plataforma: cliente de endpoints (`api`), event bus inter-dominio (`bus`), `session`, `team` (estado transversal) y el **servicio de storage**.
- **`@demo/ui`** — el design system: tokens y componentes base (`Screen`, `Chip`, `EmptyState`).

Separarlos refleja la realidad: el design system suele ser de un equipo de plataforma/diseño, distinto del equipo dueño de la lógica común. Puedes tener **uno o varios** commons según tu organización.

### ¿Estado compartido o estado del dominio?

- Estado **de un dominio** (efímero, privado): se queda en el dominio (p.ej. el flujo Lista→Detalle pasa el Pokémon por params de navegación).
- Estado **transversal** (lo leen varios dominios): vive en commons. En la demo, `team` (mi equipo) lo escribe Catálogo (estrella) y Equipo (gestión), y lo lee Cuenta (conteo). Por eso su contrato está en `@demo/commons/team`, no dentro de un dominio.

> Footgun real encontrado: un selector de zustand que devuelve `Object.values(...)` crea un array nuevo en cada llamada y rompe `useSyncExternalStore` (bucle infinito). Selecciona la referencia estable (el mapa) y deriva con `useMemo`.

## Nativo en el host, contrato en commons (storage)

`react-native` no deja enviar código nativo por la red; solo JavaScript. El patrón para que un dominio use algo nativo (storage, Keychain, un TurboModule) sin tenerlo:

1. **commons define el contrato** (`@demo/commons/storage`): una interfaz `KeyValueStore` y dos ranuras `localStorage` / `secureStorage`, con una implementación por defecto en memoria.
2. **el host inyecta la implementación nativa** al arrancar (`configureStorage({ local: AsyncStorage })` en `apps/host/index.js`).
3. **el dominio consume el contrato** (`localStorage.setItem(...)`) sin saber qué hay detrás.

Así, el dominio Equipo persiste "mi equipo" llamando a `@demo/commons`, que realmente escribe en AsyncStorage del host. El mismo patrón servirá para el `secureStorage` (Keychain) en Cuenta.

## Singletons nativos: SIEMPRE compartidos

Las librerías con vista nativa (`react-native-safe-area-context`, `react-native-screens`, Reanimated, worklets) **deben** ser singletons aunque un dominio las use solo de forma transitiva (p.ej. `@react-navigation/native-stack` arrastra `safe-area-context`). Si no, el dominio bundlea su propia copia y al registrar la vista nativa explota:

```
Invariant Violation: Tried to register two views with the same name RNCSafeAreaProvider
```

Por eso `packages/commons/mf-shared.mjs` marca esos paquetes como compartidos **siempre** (no solo si el contenedor los declara).

## Cómo verificarlo

1. `pnpm dev:host`, `pnpm dev:catalogo`, `pnpm dev:equipo`, `pnpm dev:cuenta`, luego `pnpm ios`.
2. **Convivencia:** las 3 pestañas montan 3 dominios remotos distintos (mira los puertos en los logs del ScriptManager).
3. **Cross-domain:** marca un Pokémon en Catálogo (estrella) → aparece en "Mi equipo" y el conteo sube en Cuenta. Tres bundles distintos, un único `team` store.
4. **Persistencia:** mata y relanza la app → tu equipo sigue ahí (cargado de AsyncStorage vía el servicio de storage).
5. **Inter-dominio:** en "Mi equipo", "Explorar catálogo" te lleva a la pestaña Catálogo (evento → shell).

## Mapeo a tu organización

| Esta demo | Tu super-app (ejemplo fintech) |
|-----------|-------------------------------|
| `mfe-catalogo` | `mfe-creditos` (simulador, solicitud, gestión) |
| `mfe-cuenta` | `mfe-onboarding` (login, cuentas nuevas) |
| `mfe-equipo` | `mfe-cuenta` (saldo, movimientos) |
| `@demo/commons` | tu commons: HTTP, sesión/auth, storage, feature flags |
| `@demo/ui` | tu design system |

Cada squad es dueño de su carpeta `mfe-*`, la construye y la despliega; los commons los mantiene plataforma. Eso es lo que esta arquitectura habilita.

← [05 · Reanimated](05-reanimated.md) · Siguiente: [07 · Almacenamiento local y seguro →](07-storage-local-y-seguro.md)
