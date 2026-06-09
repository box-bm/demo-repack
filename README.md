# Demo: Microfrontends en React Native con Re.Pack

Demo-tutorial de **microfrontends (MFE)** para una app móvil en **React Native puro (sin Expo)**, usando **Re.Pack 5** (bundler basado en Rspack) y **Module Federation 2.0**. Caso de ejemplo: **PokeAPI**.

> Objetivo: material para evaluar en el trabajo cómo se comportan los microfrontends en móvil — comunicación entre ellos, devtools, rendimiento vs. monolito, módulos nativos, Reanimated, almacenamiento y ofuscación.

## ¿Qué es esto y por qué?

En web, los microfrontends permiten que varios equipos desplieguen partes de una misma app de forma independiente. En móvil esto es más difícil porque el binario nativo se compila y publica como una sola unidad en las tiendas. **Re.Pack + Module Federation** resuelven la parte de JavaScript: el binario nativo (el _host_) es un cascarón delgado y las pantallas de negocio se descargan y ejecutan **en runtime** desde bundles servidos por separado (los _remotes_).

```
┌─────────────────────────── BINARIO NATIVO (host) ───────────────────────────┐
│  React · React Native · Navegación · @demo/shared (bus + store)  [singletons] │
│                                                                               │
│   Pantalla Home (local)         Pantalla Pokedex → import('Pokedex/...')      │
│                                         │                                     │
└─────────────────────────────────────────┼─────────────────────────────────────┘
                                           │  descarga en runtime (HTTP)
                                           ▼
                          ┌──────────────────────────────┐
                          │  MFE Pokedex (remote, :9001)  │  ← bundle JS independiente
                          │  expone ./PokedexApp          │     (no va en el binario)
                          └──────────────────────────────┘
```

## Estado actual (por capas)

| Capa | Contenido | Estado |
|------|-----------|--------|
| 0 | Monorepo pnpm + paquete `shared` (PokeAPI, event bus, store, tokens) | ✅ |
| 1 | Host RN + MFE Pokedex (carga remota, lista + búsqueda) | ✅ |
| 2 | 2º MFE (detalle) + comunicación + Reanimated | ✅ |
| 3 | Storage local (AsyncStorage) y seguro (Keychain) | ⏳ |
| 4 | Módulo nativo propio (TurboModule) | ⏳ |
| 5 | Monolito + comparativa de rendimiento | ⏳ |
| 6 | DevTools y debug | ⏳ |
| 7 | Ofuscación de código | ⏳ |
| 8 | Paridad Android | ⏳ |

El tutorial paso a paso está en [`docs/`](docs/). Empieza por [docs/00-intro.md](docs/00-intro.md).

## Estructura

```
apps/
  host/              App shell (RN 0.85, único binario nativo). Re.Pack como host MF.
packages/
  shared/            Núcleo compartido (singleton MF): PokeAPI, event bus, store, tokens.
  mfe-pokedex/       Microfrontend remoto: lista + búsqueda de Pokémon.
  mfe-detail/        Microfrontend remoto: ficha del Pokémon con animaciones Reanimated.
docs/                Tutorial paso a paso.
```

## Requisitos

- Node ≥ 20 (probado con Node 26)
- pnpm ≥ 10
- Xcode (iOS) — probado con Xcode 26, simulador iPhone 17
- Ruby + CocoaPods (para iOS)

## Arranque rápido (iOS)

```bash
# 1. Instalar dependencias del monorepo
pnpm install

# 2. Instalar pods del host (solo la primera vez o tras cambios nativos)
#    Nota: en macOS con Ruby 3.4 exporta el locale para evitar un fallo de CocoaPods:
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
pnpm --filter @demo/host pods

# 3. Levantar los dev-servers (cada uno en su terminal)
pnpm dev:host       # host    → http://localhost:8081
pnpm dev:pokedex    # Pokedex → http://localhost:9001
pnpm dev:detail     # Detail  → http://localhost:9002

# 4. Compilar y ejecutar la app en el simulador (otra terminal)
pnpm ios
```

Verás la pantalla **Home** del host. Al pulsar **"Abrir Pokedex"** el host descarga el microfrontend desde `:9001` y lo monta. En los logs del dev-server del host aparece la traza del `ScriptManager` descargando el bundle remoto.

> Cada microfrontend tiene su **propio** dev-server. Eso es lo que permite, en producción, desplegar cada uno por separado sin recompilar el binario.

## Comandos útiles

```bash
pnpm dev:host          # dev-server del host (:8081)
pnpm dev:pokedex       # dev-server del MFE Pokedex (:9001)
pnpm ios               # build + run en simulador iOS
pnpm typecheck         # typecheck de todos los paquetes
```
