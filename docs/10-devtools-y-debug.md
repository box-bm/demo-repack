# 10 · DevTools y depuración de microfrontends

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · **10 DevTools** · [11 Migración](11-migracion.md)

Depurar una app de microfrontends tiene retos que un monolito no tiene: el código se carga **por red**, en **varios bundles**, desde **varios servidores**. Estas son las herramientas y técnicas, de la más general a la más específica de MFE.

## 1. React Native DevTools (depurador general)

Es **una sola** herramienta para **toda** la app, porque aunque haya muchos bundles, todos corren en **un único runtime de Hermes** en el host. Abre el **dev menu** (en el simulador: `Cmd+D`, o sacude el dispositivo) → **Open DevTools**. Tienes:
- **Console** y breakpoints sobre el código de cualquier dominio.
- **Components** (árbol de React) — verás los componentes de los dominios remotos como si fueran locales.
- **Profiler** y **Network**.

No hay nada "especial" que hacer por ser MFE: como el runtime es compartido, depuras los remotos igual que el host.

> Flipper está **deprecado** en RN moderno; usa React Native DevTools.

## 2. El dev-server de Re.Pack (build y HMR)

Cada dominio tiene su propio dev-server (host :8085, Catálogo :9001, Equipo :9002, Cuenta :9003). En su terminal ves:
- la **compilación** de cada plataforma (`Compiled ios in …`),
- **HMR/Fast Refresh** al guardar,
- los **manifiestos** publicados (`Manifest Link: http://localhost:9001/ios/mf-manifest.json`).

Tener servidores separados es justo lo que permite que cada squad itere sin tocar a los demás.

## 3. Trazas de carga de remotos (ScriptManager)

El host instrumenta el ciclo de vida de carga de cada dominio (`apps/host/index.js`):

```
[MFE] resolviendo "Cuenta" (pedido por …)
[MFE] descargando bundle: http://localhost:9003/ios/Cuenta.container.js.bundle
[MFE] descargando bundle: http://localhost:9003/ios/__federation_expose_CuentaApp.chunk.bundle
[MFE] cargado: …
[MFE] error cargando bundle: …
```

Esto responde la pregunta típica de MFE: *"¿de dónde salió este código y por qué falla?"*. Si un dominio no carga, aquí ves la URL exacta y el error.

## 4. Degradación de fallos (error boundary)

Cargar un remoto puede fallar por causas que un monolito no tiene (servidor caído, red, versión incompatible). El host envuelve cada dominio en `RemoteErrorBoundary` (`apps/host/src/components/RemoteErrorBoundary.tsx`). **Pruébalo:** mata el dev-server de un dominio (`Ctrl+C` en `dev:cuenta`) y entra a su pestaña → verás el error con un botón **Reintentar** en vez de un crash. Relevántalo y reintenta.

## 5. Inspeccionar el "contrato" de cada dominio (Module Federation)

Cada dominio publica un `mf-manifest.json` con lo que **expone** y los **singletons** que comparte (con versiones). Inspecciónalo con la herramienta incluida (sin dependencias):

```bash
pnpm mfe:inspect            # lee los manifiestos de los dominios en marcha
```

Salida (resumen):

```
● Cuenta  :9003
  remoteEntry: Cuenta.container.js.bundle
  expone:      CuentaApp
  comparte:    21 módulos
     - @demo/commons@0.1.0 (singleton)
     - @demo/ui@0.1.0 (singleton)
     - react@19.2.3 (singleton)
     - react-native@0.85.3 (singleton)
     - react-native-safe-area-context@5.8.0 (singleton)
     …
```

**Por qué importa:** si un mismo módulo singleton apareciera con **versiones distintas** entre dominios, Module Federation crearía instancias duplicadas (dos Reacts, dos stores) y rompería hooks/estado. Esta vista es tu primer chequeo cuando algo "compartido" se comporta raro. También puedes mirar `mf-stats.json` (`curl localhost:9003/ios/mf-stats.json`) para el grafo de módulos.

## 6. Source maps

Re.Pack emite source maps también para los chunks remotos, así que los stack traces y breakpoints apuntan a tu TypeScript original, no al bundle. En release puedes subir los maps a tu herramienta de crash reporting para simbolicar errores de cualquier dominio.

## 7. Análisis de tamaño de bundle

- El propio build imprime una tabla de **assets** con tamaños por chunk (`assets by path *.bundle …`).
- El `mf-manifest.json` / `mf-stats.json` listan los módulos compartidos y expuestos.

> Nota: `@rsdoctor/rspack-plugin` (el analizador visual de Rspack) **no es compatible** con la versión de `resolve.fallback` que usa Re.Pack 5.2 (`Given napi value is not an array`). Por eso aquí usamos la inspección de manifiestos + la tabla de assets. Si en el futuro Re.Pack/Rsdoctor se alinean, sería el analizador visual ideal.

## Checklist de depuración cuando un dominio falla

1. ¿Está levantado su dev-server? (`pnpm mfe:inspect` lo dice.)
2. ¿Qué URL intenta cargar? (trazas `[MFE]` en la consola del host.)
3. ¿Hay divergencia de versiones en sus singletons? (`pnpm mfe:inspect`.)
4. ¿El error boundary muestra el mensaje? Úsalo para ver la causa.
5. Para errores de lógica, abre React Native DevTools y depura como en un monolito.

← [09 · Ofuscación](09-ofuscacion.md) · Siguiente: [11 · Guía de migración →](11-migracion.md)
