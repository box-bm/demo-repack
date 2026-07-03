# 08 · Módulo nativo propio (TurboModule)

> [00 Intro](00-intro.md) · [01 Setup monorepo](01-setup-monorepo.md) · [02 Module Federation](02-module-federation-basics.md) · [03 Host + primer MFE](03-host-y-primer-mfe.md) · [04 Comunicación](04-comunicacion-entre-mfes.md) · [05 Reanimated](05-reanimated.md) · [06 Dominios por negocio](06-dominios-por-negocio.md) · [07 Storage](07-storage-local-y-seguro.md) · **08 Módulo nativo** · [09 Ofuscación](09-ofuscacion.md) · [10 DevTools](10-devtools-y-debug.md) · [11 Migración](11-migracion.md)
>
> Un TurboModule propio, compilado en el host y consumido por un dominio.

Este capítulo cierra la idea que recorre toda la demo: **lo nativo vive en el host; los dominios consumen su interfaz JavaScript.** Aquí lo hacemos con un módulo nativo escrito **desde cero** (no una librería de terceros), usando la **New Architecture** de React Native y **Codegen**.

## Qué es y qué NO

- Un **TurboModule** es un módulo nativo de la New Architecture: se comunica con JS por **JSI** (sin el puente asíncrono antiguo), lo que permite incluso llamadas **síncronas**.
- **Codegen** genera el "pegamento" entre tu spec en TypeScript y tu código nativo, a partir de un archivo `Native*.ts`.
- Un módulo nativo **no viaja por Module Federation**: su código compila dentro del binario del host. Un dominio remoto solo puede llamar a su **interfaz JS**.

## El paquete `@demo/native-device`

Lo empaquetamos como una **librería del monorepo** (lo realista: un equipo de plataforma publica un módulo nativo que los squads consumen). Estructura:

```
packages/native-device/
  package.json            # codegenConfig (le dice a Codegen qué generar)
  RepackDevice.podspec    # publica el código nativo como un pod autolinkeable
  src/
    NativeRepackDevice.ts # la SPEC (Codegen la lee por el prefijo "Native")
    index.ts              # API JS amigable que envuelve el TurboModule
  ios/
    RCTNativeRepackDevice.h   # implementación nativa (cumple el protocolo generado)
    RCTNativeRepackDevice.mm
```

### 1. La spec (TypeScript) — `src/NativeRepackDevice.ts`

```ts
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  getDeviceName(): string;
  getSystemName(): string;
  getSystemVersion(): string;
  getModelId(): string;
  isEmulator(): boolean;       // métodos SÍNCRONOS que devuelven primitivos
  getUptimeSeconds(): number;
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeRepackDevice');
```

`getEnforcing('NativeRepackDevice')` lanza si el módulo no está registrado en el binario. Por eso solo funciona dentro del host (que lo compila); en standalone, lo capturamos y degradamos.

### 2. Config de Codegen — `package.json`

```jsonc
"codegenConfig": {
  "name": "NativeRepackDeviceSpec",      // nombre base de los artefactos generados
  "type": "modules",
  "jsSrcsDir": "src",
  "ios": { "modulesProvider": { "NativeRepackDevice": "RCTNativeRepackDevice" } }
}
```

A partir de la spec, Codegen genera (durante `pod install`):
- el **protocolo** `NativeRepackDeviceSpec` (lo que tu clase nativa debe cumplir),
- la **clase JSI** `NativeRepackDeviceSpecJSI` (el binding),
- el header `<NativeRepackDeviceSpec/NativeRepackDeviceSpec.h>`.

### 3. La implementación nativa (Obj-C++) — `ios/RCTNativeRepackDevice.mm`

La clase cumple el protocolo generado y devuelve datos reales del dispositivo:

```objc
+ (NSString *)moduleName { return @"NativeRepackDevice"; }

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  return std::make_shared<facebook::react::NativeRepackDeviceSpecJSI>(params);
}

- (NSString *)getDeviceName    { return UIDevice.currentDevice.name; }
- (NSString *)getSystemVersion { return UIDevice.currentDevice.systemVersion; }
- (NSNumber *)isEmulator {
#if TARGET_OS_SIMULATOR
  return @YES;
#else
  return @NO;
#endif
}
- (NSNumber *)getUptimeSeconds { return @(NSProcessInfo.processInfo.systemUptime); }
// ...
```

> Las firmas (NSString* / NSNumber*) deben coincidir EXACTAMENTE con las del protocolo generado, o el build falla por no conformar al protocolo. Conviene mirar el header generado en `ios/build/generated/ios/ReactCodegen/...` tras `pod install`.

### 4. El podspec — autolinking

`RepackDevice.podspec` usa `install_modules_dependencies(s)`, que configura las dependencias de la New Architecture y enlaza el código de Codegen. Al listar `@demo/native-device` como dependencia del host, el autolinking de React Native descubre el pod y lo instala.

## El consumo desde un dominio

El dominio **Cuenta** muestra una tarjeta "Dispositivo" (`packages/mfe-cuenta/src/DeviceCard.tsx`) que llama a la API JS del módulo:

```tsx
import { getDeviceInfo } from '@demo/native-device';

const info = getDeviceInfo();   // síncrono: { deviceName, systemVersion, modelId, isEmulator, ... }
```

El dominio es un **bundle remoto** descargado por red; el módulo nativo está en el **binario**. La llamada cruza esa frontera por el registro global de TurboModules.

## Pasos para añadirlo (resumen reproducible)

```bash
# 1. crear el paquete (spec + codegenConfig + ios/*.h/.mm + podspec)
# 2. declararlo como dependencia del host (autolink) y del dominio (consumo JS)
pnpm install
# 3. Codegen + compilar el pod
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
pnpm --filter @demo/host pods        # ves: "Auto-linking ... RepackDevice", "Codegen ... NativeRepackDeviceSpec"
# 4. recompilar el binario (no basta recargar JS)
pnpm ios
```

## Verificación

En la pestaña **Cuenta**, la tarjeta "📱 Dispositivo (módulo nativo)" muestra datos reales: nombre, sistema (iOS 26.5), modelo (p.ej. `iPhone18,3`), si es emulador (Sí en simulador) y uptime. Esos valores los produce **tu** código Obj-C++, llamado síncronamente desde un microfrontend.

(Verificado en simulador iPhone 17 durante el desarrollo de esta capa.)

## La conclusión para el equipo

- Un squad de **plataforma** puede crear módulos nativos (TurboModules) y publicarlos como paquetes; los squads de **negocio** los consumen como una API JS estable.
- Pero recuerda: añadir o cambiar un módulo nativo **obliga a recompilar y publicar el binario** (tienda). Solo el JavaScript de los dominios se actualiza por red. Esa línea define qué va en la "plataforma" y qué en los "dominios".

← [07 · Storage](07-storage-local-y-seguro.md) · Siguiente: [09 · Ofuscación →](09-ofuscacion.md)
