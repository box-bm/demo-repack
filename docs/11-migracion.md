# 11 · Guía de migración: de monolito a microfrontends por dominio

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · [08 Módulo nativo](08-modulo-nativo-turbomodule.md) · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · **11 Migración**

> Cómo llevar una app React Native **monolítica** existente a la arquitectura por
> dominios de esta demo, **sin big-bang**, repartiendo la propiedad por squads.
> Ejemplo guía: una **super-app fintech** con departamentos de **Onboarding/Login**,
> **Créditos**, **Cuenta** y **Pagos**.

> Esta guía es estratégica (orden, contratos, ownership, riesgos). La mecánica
> técnica está en los capítulos [02 (Module Federation)](02-module-federation-basics.md),
> [03 (host + dominio)](03-host-y-primer-mfe.md) y [06 (dominios)](06-dominios-por-negocio.md).

## 0. ¿Por qué migrar? (y cuándo NO)

**Señales de que tu monolito lo pide:**
- Varios squads tocando el mismo repo/binario y **pisándose** en releases.
- Un cambio en Créditos obliga a **re-testear y re-publicar** toda la app.
- El ciclo de release está acoplado al equipo más lento.
- Quieres entregar fixes/experimentos de un dominio **sin pasar por la tienda** cada vez.

**Cuándo NO migrar (todavía):** un solo equipo pequeño, una app simple, o sin
problema real de acoplamiento. Los microfrontends **añaden complejidad de
infraestructura** (versionado, despliegue de bundles, observabilidad). Migra
cuando el dolor organizativo lo justifique, no por moda.

## 1. El estado destino

```
Binario (host shell)  ── tab bar / router de dominios · sesión · ScriptManager
   │            │            │             │
 Onboarding   Créditos     Cuenta        Pagos        ← cada uno un MFE (remote),
 (squad A)    (squad B)    (squad C)     (squad D)       dueño de su vertical
   └────────────┴─────┬──────┴─────────────┘
            @demo/commons (HTTP/endpoints, sesión/auth, storage, bus, contratos)
            @demo/ui      (design system)
```

- **Host = plataforma:** shell, navegación entre dominios, sesión, infra de carga. No tiene lógica de negocio.
- **Dominio = negocio:** todas sus pantallas, su navegación interna, su estado, su lógica. Lo posee un squad.
- **Commons = transversal:** lo mantiene un equipo de plataforma; los dominios lo consumen como singletons.

## 2. Estrategia: strangler fig (estrangulamiento), no big-bang

Migra **un dominio a la vez**, dejando el resto en el monolito, hasta vaciarlo. En cada paso la app sigue funcionando y publicándose normal.

### Fase A — Cambiar el bundler (sin tocar features)
1. Reemplaza **Metro por Re.Pack** en el app actual (`react-native.config.js` + `rspack.config.mjs`). Ver [cap. 03](03-host-y-primer-mfe.md).
2. **Verifica paridad**: la app compila y se comporta igual. Aún no hay microfrontends; solo cambiaste el bundler.
3. Gotchas a vigilar (ver memoria del proyecto): locale de CocoaPods, pnpm hoisting, JSON en config, Reanimated/worklets.

> Riesgo bajo, valor de desbloqueo alto: sin Re.Pack no hay Module Federation.

### Fase B — Extraer la plataforma compartida
4. Crea **`@demo/commons`** y mueve lo transversal: cliente HTTP/endpoints, **sesión/auth**, **storage** (contrato + impl nativa inyectada por el host, ver [cap. 07](07-storage-local-y-seguro.md)), event bus, contratos de navegación.
5. Crea **`@demo/ui`** (design system) y mueve tokens/componentes base.
6. Declara ambos como **singletons** de Module Federation (`packages/commons/mf-shared.mjs`).

> Esto es lo que hace posible que los dominios se comuniquen y compartan sin acoplarse entre sí.

### Fase C — Convertir el host en shell
7. El host pasa a ser un **cascarón con tab bar / router** que monta dominios. Al principio, los "dominios" pueden ser aún módulos locales; el objetivo es separar **shell** de **negocio**.

### Fase D — Extraer el primer dominio (el piloto)
8. Elige el **primer dominio** por estos criterios:
   - **Bajo acoplamiento** con el resto (pocas dependencias cruzadas).
   - **Equipo motivado** y con capacidad.
   - **Valor/visibilidad** suficiente para demostrar el modelo.
   - *Sugerencia fintech:* **Onboarding/Login** suele ser buen piloto (entrada acotada), o un dominio nuevo "greenfield". **Créditos** (mucha lógica) conviene migrarlo cuando el patrón ya esté rodado.
9. Conviértelo en **remote MF** (su `rspack.config.mjs` con `exposes`, su navegación interna). El host lo carga con `import('Dominio/DominioApp')` + Suspense + **error boundary** ([cap. 03](03-host-y-primer-mfe.md)).
10. Define sus **contratos** con commons: qué eventos emite/escucha, qué lee/escribe del estado compartido, qué endpoints usa.

### Fase E — Iterar dominio por dominio
11. Repite D para **Cuenta**, **Pagos**, **Créditos**… Cada squad migra el suyo. El monolito se "estrangula" hasta quedar vacío (o quedar solo como host).

## 3. Contratos y versionado (lo que más duele si se ignora)

- **Singletons:** `react`, `react-native`, `@demo/commons`, `@demo/ui`, navegación, libs nativas. **Misma versión en todos** los dominios; divérgelas y MF crea instancias duplicadas. Chequéalo con `pnpm mfe:inspect` ([cap. 10](10-devtools-y-debug.md)).
- **Semver de commons:** trata `@demo/commons` como una **API pública**. Un cambio de forma en un evento o en el store es un **breaking change** para todos los dominios → versiónalo y comunícalo.
- **Compatibilidad host↔dominio:** el host provee los singletons (eager); un dominio compilado contra una versión incompatible fallará al cargar. Define una **matriz de compatibilidad** (qué versión de commons exige cada versión de dominio).

## 4. Propiedad y gobernanza (organizativo)

| Pieza | Dueño | Responsabilidad |
|-------|-------|-----------------|
| `apps/host` | Plataforma/Core | shell, navegación entre dominios, sesión, infra de carga, release del binario |
| `@demo/commons` | Plataforma/Core | HTTP, auth, storage, bus, contratos |
| `@demo/ui` | Design System | tokens y componentes |
| `mfe-onboarding` | Squad Identidad | login, registro |
| `mfe-creditos` | Squad Créditos | simulador, solicitud, gestión |
| `mfe-cuenta` | Squad Cuenta | saldo, movimientos, perfil |
| `mfe-pagos` | Squad Pagos | envíos, historial |

- Usa **CODEOWNERS** por carpeta para reflejar esto en el repo.
- Decide repo **mono** (un monorepo, simple para empezar) vs **poly** (un repo por squad, más independencia, más fricción de versionado). Empieza monorepo.

## 5. La frontera nativa (regla de oro)

- **Lo nativo va en el binario del host:** TurboModules, permisos, SDKs nativos, Reanimated, Keychain… No viaja por Module Federation. Añadirlo o cambiarlo **obliga a recompilar y publicar el binario** (tienda).
- **Solo el JavaScript de los dominios se actualiza por red.** Decide explícitamente qué capacidades nativas expone la plataforma (vía contratos en `@demo/commons`, como hicimos con storage y device info), para que los squads no necesiten tocar nativo.
- **Reglas de tienda:** Apple/Google permiten actualizar **JS** OTA (como CodePush), pero **no** código nativo ni cambiar el propósito de la app. Mantén la lógica nativa en el binario.

## 6. Infraestructura de despliegue (lo nuevo respecto a un monolito)

- **Hosting de bundles:** sirve `mf-manifest.json` + chunks de cada dominio por **CDN** (en dev son los dev-servers locales).
- **Versionado y rollback:** versiona los bundles por dominio; ten un mecanismo de **rollback** rápido (apuntar el manifiesto a la versión anterior).
- **Caché y offline:** el `ScriptManager` cachea bundles (AsyncStorage en release, ver `apps/host/index.js`) → arranques en frío y tolerancia a red.
- **Seguridad:** sirve por HTTPS; considera **ofuscación** ([cap. 09](09-ofuscacion.md)) y **Hermes** para los bundles que viajan por red; firma/valida integridad si tu amenaza lo exige.
- **Compatibilidad de release:** el binario en la tienda marca el "piso" de versiones nativas; tus bundles OTA deben ser compatibles con los binarios **aún instalados** por los usuarios.

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|-----------|
| Fallo de carga remota (red/servidor) | `RemoteErrorBoundary` + caché de bundles + reintentos |
| Versiones de singletons divergentes | `pnpm mfe:inspect` en CI; versión única forzada |
| Arranque más lento / overhead de runtime | mantener el bundle inicial mínimo; precargar dominios críticos |
| Bundle OTA incompatible con binario viejo | matriz de compatibilidad + gating por versión de app |
| Romper reglas de tienda (enviar nativo) | solo JS por red; nativo siempre en el binario |
| Observabilidad fragmentada | crash reporting con source maps por dominio; trazas `[MFE]` |

## 8. Checklist de readiness por dominio

Antes de declarar un dominio "migrado":
- [ ] Es un **remote MF** con `exposes` y navegación interna propia.
- [ ] Sus **singletons** coinciden en versión con el resto (`pnpm mfe:inspect`).
- [ ] Sus **contratos** con commons (eventos, estado, endpoints) están documentados.
- [ ] Tiene **error boundary** en el host y degrada con gracia.
- [ ] No incluye **código nativo** propio (lo consume vía commons).
- [ ] Tiene **CODEOWNERS** y un squad responsable.
- [ ] Pipeline de **build + publicación de bundle** (CDN) y **rollback**.
- [ ] **Crash reporting** con source maps.

## 9. Métricas de éxito

- **Independencia de release:** % de cambios de un dominio entregados **sin** release del binario.
- **Lead time** por squad (de commit a producción) — debería bajar.
- **Blast radius:** incidencias de un dominio que **no** afectan a otros.
- **Tamaño del bundle inicial** y **TTI** estables o mejores.

---

### Resumen en una frase

Migra **por capas y por dominios** (strangler fig): primero el bundler, luego la
plataforma compartida, luego el host como shell, y después un dominio a la vez —
cada squad dueño de su vertical— manteniendo lo nativo en el binario y solo el
JavaScript viajando por red.

← [10 · DevTools](10-devtools-y-debug.md)
