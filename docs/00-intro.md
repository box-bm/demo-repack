# 00 · Introducción: microfrontends en móvil

> Tutorial de la demo. Capítulos:
> **00 Intro** · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)

> ⚠️ **Nota de evolución.** Los capítulos 01–05 enseñan la **mecánica** de Module
> Federation y Reanimated usando una primera estructura (MFEs `Pokedex`/`Detail`
> y el paquete `@demo/shared`). La demo evolucionó después a un modelo por
> **dominios de negocio**: `Pokedex`+`Detail` se fusionaron en el dominio
> **Catálogo**, y `@demo/shared` se dividió en **`@demo/commons`** + **`@demo/ui`**.
> El modelo vigente (el que importa para tu organización) está en
> [06 · Dominios por negocio](06-dominios-por-negocio.md). La mecánica de 01–05
> sigue siendo válida; solo cambian los nombres y dónde se trazan las fronteras.

## El problema

Una app móvil grande la suelen mantener varios equipos. En web, los **microfrontends** permiten que cada equipo construya, pruebe y **despliegue** su parte de forma independiente. En móvil esto choca con una realidad: el binario nativo (`.ipa` / `.aab`) se compila como **una sola unidad** y se publica en App Store / Play Store con su ciclo de revisión.

¿Se puede tener despliegue independiente de funcionalidades sin pasar por la tienda cada vez? Para la capa de **JavaScript**, sí: con **Re.Pack** + **Module Federation**.

## La idea

- El **host** es el único binario nativo. Es un cascarón delgado: contiene React, React Native, la navegación, los módulos nativos y poco más.
- Cada **microfrontend (MFE)** es un **bundle de JavaScript independiente** (un _remote_) que se sirve por HTTP y se descarga **en runtime**.
- El host carga los MFEs cuando los necesita, como si fueran `import()` dinámicos — pero el módulo importado vive en **otro servidor / otro despliegue**.

```
import('Pokedex/PokedexApp')   // ← no es un archivo local; se descarga en runtime
```

## ¿Qué NO resuelve esto?

Importante para no generar expectativas falsas en el equipo:

- **El código nativo no viaja por Module Federation.** Un TurboModule, Reanimated, Keychain… deben estar **compilados dentro del binario del host**. Los MFEs solo envían/recargan **JavaScript**; consumen la parte nativa que el host ya trae linkeada. (Lo veremos en la capa de módulos nativos.)
- **Reglas de las tiendas.** Apple permite descargar/ejecutar JS (es como funcionan las OTA updates tipo CodePush), pero **no** código nativo ni cambios que alteren el propósito de la app. Mantén la lógica nativa en el binario.

## ¿Qué es Re.Pack?

[Re.Pack](https://re-pack.dev) es un toolkit que reemplaza el bundler por defecto de React Native (Metro) por uno basado en **Rspack/webpack**. Eso desbloquea el ecosistema de **Module Federation**, code splitting avanzado, y más control del pipeline de build (útil, por ejemplo, para **ofuscación**). En su versión 5 usa **Rspack** (un bundler en Rust, muy rápido) y **Module Federation 2.0**.

## Qué construye esta demo

Una mini-Pokédex partida en microfrontends, para poder tocar con las manos:

1. **Comunicación entre MFEs** — event bus + store compartidos como _singletons_.
2. **DevTools / debug** — cómo se depura esto.
3. **Rendimiento** — MFE vs. un monolito equivalente.
4. **Módulos nativos**, **Reanimated**, **almacenamiento** local y seguro.
5. **Ofuscación** del JavaScript.

> Esta primera entrega cubre la **fundación**: el monorepo, el host y el primer microfrontend (Pokedex) cargándose en runtime. El resto se construye por capas encima de esta base.

Siguiente: [01 · Setup del monorepo →](01-setup-monorepo.md)
