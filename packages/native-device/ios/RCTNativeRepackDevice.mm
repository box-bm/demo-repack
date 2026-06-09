#import "RCTNativeRepackDevice.h"

#import <UIKit/UIKit.h>
#import <sys/utsname.h>

@implementation RCTNativeRepackDevice

// Nombre con el que JS encuentra el módulo: TurboModuleRegistry.getEnforcing('NativeRepackDevice').
+ (NSString *)moduleName
{
  return @"NativeRepackDevice";
}

// Conecta esta clase nativa con el binding JSI que generó Codegen.
- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeRepackDeviceSpecJSI>(params);
}

- (NSString *)getDeviceName
{
  return UIDevice.currentDevice.name;
}

- (NSString *)getSystemName
{
  return UIDevice.currentDevice.systemName;
}

- (NSString *)getSystemVersion
{
  return UIDevice.currentDevice.systemVersion;
}

- (NSString *)getModelId
{
  // En simulador, el identificador del dispositivo simulado viene por env.
  const char *simModel = getenv("SIMULATOR_MODEL_IDENTIFIER");
  if (simModel != NULL) {
    return [NSString stringWithUTF8String:simModel];
  }
  // En dispositivo real, el identificador de hardware (p.ej. "iPhone16,1").
  struct utsname systemInfo;
  uname(&systemInfo);
  return [NSString stringWithUTF8String:systemInfo.machine];
}

- (NSNumber *)isEmulator
{
#if TARGET_OS_SIMULATOR
  return @YES;
#else
  return @NO;
#endif
}

- (NSNumber *)getUptimeSeconds
{
  return @(NSProcessInfo.processInfo.systemUptime);
}

@end
