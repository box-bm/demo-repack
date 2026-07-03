# 01 · Setup del monorepo

> [00 Intro](00-intro.md) · **01 Setup monorepo** · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

## ¿Por qué un monorepo?

Los microfrontends comparten contratos (tipos, cliente de API, el bus de eventos). Un monorepo permite:

- Compartir un paquete `@demo/shared` sin publicarlo a un registro.
- Versionar host y MFEs juntos durante el desarrollo de la demo.
- Levantar varios dev-servers desde una sola raíz.

Usamos **pnpm workspaces**.

## Estructura

```
Demo-Repack/
├── pnpm-workspace.yaml      # qué carpetas son workspaces
├── package.json            # scripts orquestadores
├── tsconfig.base.json      # config TS común
├── .npmrc                  # node-linker=hoisted (clave para RN, ver abajo)
├── apps/
│   └── host/               # la app shell (binario nativo)
└── packages/
    ├── shared/             # núcleo compartido
    └── mfe-pokedex/        # primer microfrontend
```

`pnpm-workspace.yaml`:

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'tools/*'
```

## El detalle que SÍ importa: `.npmrc`

React Native y CocoaPods (autolinking nativo) esperan un `node_modules` **plano**, no la estructura estricta de symlinks que pnpm usa por defecto. Si no lo configuras, el autolinking nativo y `pod install` fallan de formas raras. Por eso:

```ini
# .npmrc
node-linker=hoisted
shamefully-hoist=true
public-hoist-pattern[]=*
```

`node-linker=hoisted` hace que pnpm instale un `node_modules` plano (como npm/yarn clásico), que es lo que el toolchain nativo de RN sabe resolver.

## El paquete `@demo/shared`

Es el corazón de la comunicación entre microfrontends. Contiene **solo JavaScript/TypeScript** (sin dependencias nativas), así es 100% portable por Module Federation:

| Archivo | Qué es |
|---------|--------|
| `src/types.ts` | Tipos del dominio PokeAPI. |
| `src/api.ts` | Cliente PokeAPI (`fetch`). |
| `src/bus.ts` | **Event bus** tipado (mitt) — comunicación efímera. |
| `src/store.ts` | **Store global** (zustand) — estado reactivo compartido. |
| `src/tokens.ts` | Design tokens (colores, espaciado…). |
| `mf-shared.mjs` | Config compartida de Module Federation (ver cap. 02). |

Un truco clave: el `package.json` de `shared` apunta su `main`/`types` directamente al **código fuente TypeScript**:

```jsonc
{
  "main": "./src/index.ts",
  "types": "./src/index.ts"
}
```

Como Re.Pack/Rspack transpila TS, no necesitamos un paso de build para `shared`: host y MFEs lo consumen como fuente. Menos fricción para una demo.

> ⚠️ **Cuidado con duplicar React.** Al principio `shared` declaraba su propia versión de `react` en `devDependencies`. Con `node-linker=hoisted`, una versión distinta a la del host crea **dos copias de React** en disco y rompe el singleton (hooks que fallan). Solución: `shared` declara `react`/`react-native` solo como `peerDependencies` (`"*"`), nunca con una versión fija propia.

## Instalación

```bash
pnpm install
```

Esto resuelve los 3 workspaces y deja `node_modules` plano en la raíz.

← [00 · Intro](00-intro.md) · Siguiente: [02 · Module Federation, conceptos →](02-module-federation-basics.md)
