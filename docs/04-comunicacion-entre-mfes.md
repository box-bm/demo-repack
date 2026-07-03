# 04 · Comunicación entre microfrontends

> [00 Intro](00-intro.md) · [01 Setup](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + 1er MFE](03-host-y-primer-mfe.md) · **04 Comunicación** · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

Esta es **la** pregunta del millón con microfrontends: si cada MFE es un bundle independiente cargado en runtime, **¿cómo se hablan entre ellos?** La demo muestra tres patrones, todos apoyados en que `@demo/shared` es un **singleton de Module Federation** (una sola instancia en memoria para todos los contenedores).

## El flujo de la demo

```
[MFE Pokedex]                 [HOST]                    [MFE Detail]
  toca Charmander
   │ 1. store.setSelected(charmander)
   │ 2. bus.emit('pokemon:selected', {id,name})
   │                              │ 3. listener navega → 'Detail'
   │                              │                          │ 4. lee store.selected
   │                              │                          │ 5. fetchPokemonDetail()
   │                              │                          ▼ render + Reanimated
```

Tres bundles distintos (Pokedex, host, Detail), servidos desde tres dev-servers distintos, coordinándose. Ninguno importa código del otro.

## Patrón 1 · Event bus (eventos efímeros)

`packages/shared/src/bus.ts` — un emisor tipado (mitt). Úsalo para **notificaciones puntuales** "fire-and-forget": "se seleccionó X", "muestra un toast", "navega a Y".

```ts
// emitir (desde el MFE Pokedex)
emit('pokemon:selected', { id: 4, name: 'charmander' });

// suscribirse (en el host, o en cualquier MFE)
const off = on('pokemon:selected', ({ name }) => { /* ... */ });
```

Los eventos están **tipados** en un único contrato (`AppEvents`), así el emisor y el receptor no se desincronizan:

```ts
export type AppEvents = {
  'pokemon:selected': { id: number; name: string };
  'toast:show': { message: string; kind?: 'info' | 'success' | 'error' };
  // ...
};
```

> Por qué funciona entre bundles: `bus` es la MISMA instancia para todos porque `@demo/shared` es `singleton`. Sin eso, cada MFE tendría su propio emisor y los eventos no cruzarían.

## Patrón 2 · Store compartido (estado reactivo)

`packages/shared/src/store.ts` — un store zustand. Úsalo para **estado que varios MFEs leen y observan**: favoritos, usuario logueado, carrito, el Pokémon seleccionado.

```ts
// el MFE Pokedex escribe
useAppStore.getState().setSelected(item);
useAppStore.getState().toggleFavorite(item);

// el MFE Detail (otro bundle) lee y se RE-RENDERIZA al cambiar
const selected = useAppStore((s) => s.selected);
const isFav = useAppStore((s) => s.isFavorite(detail.id));
```

En la demo lo ves doble:
- Marcas un favorito en **Pokedex** → la estrella también aparece marcada en **Detail** y viceversa.
- Tocas un Pokémon en **Pokedex** → **Detail** sabe cuál mostrar sin recibir props.

## Patrón 3 · Navegación orquestada por el host

Un MFE no debería conocer las rutas de otro. En su lugar, **emite un evento** y el **host** (que es quien posee el navegador) decide. Ver `apps/host/App.tsx`:

```tsx
export const navigationRef = createNavigationContainerRef<MainStackParamList>();

// listener global: cualquier MFE que emita pokemon:selected provoca navegación
on('pokemon:selected', () => {
  if (navigationRef.isReady()) navigationRef.navigate('Detail');
});
```

Así, Pokedex dispara la navegación hacia Detail **sin saber que Detail existe**: solo emite. El host es el orquestador.

## ¿Cuál uso?

| Necesidad | Patrón |
|-----------|--------|
| "Pasó algo" puntual (toast, analítica, acción) | **Event bus** |
| Estado que varios leen y observan (favoritos, sesión) | **Store compartido** |
| Cambiar de pantalla / montar otro MFE | **Evento → navegación en el host** |
| Datos de una sola pantalla, dueño claro | Props locales (no hace falta nada compartido) |

## Reglas para que no explote

1. **El contrato vive en `shared`**, no en cada MFE. Tipos de eventos y forma del store en un único sitio.
2. **`@demo/shared` SIEMPRE singleton** en todos los `rspack.config` (lo garantiza `mf-shared.mjs`). Si un MFE lo declarara distinto, tendría su propia copia del bus/store y dejaría de comunicarse.
3. **Evita acoplar MFEs entre sí.** Se comunican a través de `shared` (bus/store) y del host, nunca importándose directamente.
4. **Versiona el contrato con cuidado.** Cambiar la forma de un evento o del store es un *breaking change* para todos los MFEs que lo consumen — justo el tipo de coordinación que esta arquitectura te obliga a pensar.

← [03 · Host + primer MFE](03-host-y-primer-mfe.md) · Siguiente: [05 · Reanimated en un microfrontend →](05-reanimated.md)
