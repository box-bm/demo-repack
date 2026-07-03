# Demo: Microfrontends por dominio en React Native con Re.Pack

Demo-tutorial de **microfrontends (MFE)** para una app móvil en **React Native puro (sin Expo)**, usando **Re.Pack 5** (bundler basado en Rspack) y **Module Federation 2.0**.

El enfoque NO es partir la app por capas técnicas, sino por **dominios de negocio**: cada microfrontend es un **departamento/squad** dueño de un negocio completo (sus pantallas, su navegación, su lógica), y todos conviven en un mismo super-app. Caso de ejemplo: una **Pokédex super-app** con datos de **PokeAPI**.

> Objetivo: material para evaluar en el trabajo cómo se comportan los microfrontends por dominio en móvil — propiedad por squad, comunicación entre dominios, commons compartidos, devtools, rendimiento, módulos nativos, Reanimated, almacenamiento y ofuscación.

## La idea en un diagrama

```
        ┌──────────────── HOST = SHELL del super-app ────────────────┐
        │  tab bar · sesión · navegación entre dominios · ScriptManager│
        └───┬───────────────────┬───────────────────┬─────────────────┘
            │ import() runtime   │                   │
      ┌─────▼─────┐        ┌─────▼─────┐       ┌─────▼─────┐
      │  CATÁLOGO │        │  EQUIPO   │       │  CUENTA   │   ← cada dominio es un
      │ (squad)   │        │ (squad)   │       │ (squad)   │     MFE remoto (:9001-3)
      │ Lista→Det.│        │ mi equipo │       │ perfil    │     con su nav propia
      │ Reanimated│        │ persistido│       │ + sesión  │
      └─────┬─────┘        └─────┬─────┘       └─────┬─────┘
            └────────────────────┼───────────────────┘
              ┌──────────────────┴──────────────────┐
              │  @demo/commons   ·   @demo/ui        │  ← "commons" compartidos
              │  api · bus · sesión · storage · team │     (singletons MF)
              └──────────────────────────────────────┘
```

- El **host** es el único binario nativo: un shell delgado con una **barra de pestañas**, donde cada pestaña monta un **dominio** descargado en runtime.
- Cada **dominio** es un negocio autónomo con su propia navegación interna. La navegación **entre** dominios la orquesta el host (por eventos del bus).
- Los **commons** (`@demo/commons`, `@demo/ui`) son singletons de Module Federation: una sola instancia de cada uno para todos los dominios.

## Estado actual

| Hito | Contenido | Estado |
|------|-----------|--------|
| Fundación MF | Host + carga remota en runtime, singletons, event bus | ✅ |
| Reanimated | Animaciones dentro de un MFE (motor nativo en host) | ✅ |
| **Dominios por negocio** | Shell con tabs + Catálogo/Equipo/Cuenta + commons/ui | ✅ |
| Storage local | "Mi equipo" persistido (servicio de storage inyectable) | ✅ |
| Storage seguro | PIN con Keychain en Cuenta | ✅ |
| Módulo nativo | TurboModule propio consumido por un dominio | ✅ |
| Ofuscación | javascript-obfuscator en el bundle del dominio | ✅ |
| DevTools | Depuración de MFEs + inspector de manifiestos | ✅ |
| Guía de migración | De monolito a MFE por dominio (fintech) | ✅ |
| Android | Paridad en Pixel | ⏳ |

> _Rendimiento monolito vs. super-app: omitido a propósito de esta demo._

El tutorial paso a paso está en [`docs/`](docs/). Empieza por [docs/00-intro.md](docs/00-intro.md); el modelo por dominios está en [docs/06-dominios-por-negocio.md](docs/06-dominios-por-negocio.md).

## Estructura

```
apps/
  host/                 Shell del super-app (RN 0.85, único binario). Tab bar + Re.Pack host.
packages/
  commons/              @demo/commons — plataforma: api PokeAPI, bus inter-dominio,
                        sesión, servicio de storage (contrato inyectable), team slice.
  ui/                   @demo/ui — design system: tokens + componentes base.
  mfe-catalogo/         Dominio Catálogo: explorar (Lista→Detalle), Reanimated.   (:9001)
  mfe-equipo/           Dominio Equipo: "mi equipo", persistido localmente.        (:9002)
  mfe-cuenta/           Dominio Cuenta: perfil, sesión, PIN seguro (Keychain), info nativa.(:9003)
  native-device/        @demo/native-device — TurboModule propio (info del dispositivo).
tools/
  obfuscation/          @demo/obfuscator — plugin Rspack de ofuscación + comparador.
  devtools/             inspect.mjs — inspector de manifiestos MF (pnpm mfe:inspect).
docs/                   Tutorial paso a paso (incl. 11-migracion.md).
```

> 📄 ¿Evaluando migrar tu app? Lee la [**guía de migración**](docs/11-migracion.md)
> (de monolito a MFE por dominio, con ejemplo fintech).

## Requisitos

- Node ≥ 20 (probado con Node 26) · pnpm ≥ 10
- Xcode (iOS) — probado con Xcode 26, simulador iPhone 17
- Ruby + CocoaPods (para iOS)

## Arranque rápido (iOS)

```bash
# 1. Dependencias del monorepo
pnpm install

# 2. Pods del host (primera vez o tras cambios nativos)
#    En macOS con Ruby 3.4, exporta el locale para evitar un fallo de CocoaPods:
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
pnpm --filter @demo/host pods

# 3. Dev-servers: host + un dominio por terminal
pnpm dev:host       # shell    → http://localhost:8085
pnpm dev:catalogo   # Catálogo → http://localhost:9001
pnpm dev:equipo     # Equipo   → http://localhost:9002
pnpm dev:cuenta     # Cuenta   → http://localhost:9003

# 4. Compilar y ejecutar la app (otra terminal)
pnpm ios
```

La app abre en la pestaña **Catálogo**, cuyo bundle se descargó de `:9001` en runtime (ver los logs del `ScriptManager` en la terminal del host). Cambia de pestaña para que el shell monte los otros dominios desde sus dev-servers.

> Cada dominio tiene su **propio** dev-server: eso es lo que permite, en producción, que cada squad despliegue su parte sin recompilar el binario.

**Prueba que de verdad es modular:** mata el dev-server de un dominio (p.ej. `Ctrl+C` en `dev:equipo`) y entra a su pestaña → verás el _error boundary_ del dominio. Relevántalo y reintenta → carga. El código no estaba en el binario: vino por la red.

## Comandos útiles

```bash
pnpm dev:host | dev:catalogo | dev:equipo | dev:cuenta   # dev-servers
pnpm ios                                                 # build + run iOS
pnpm typecheck                                           # typecheck de todo el monorepo
```
