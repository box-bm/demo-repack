/**
 * API pública de `@demo/native-device`.
 *
 * Envuelve el TurboModule en una función amigable y tipada. Los dominios
 * importan esto, no el spec directamente, para depender de una API estable.
 */
import NativeRepackDevice from './NativeRepackDevice';

export interface DeviceInfo {
  deviceName: string;
  systemName: string;
  systemVersion: string;
  modelId: string;
  isEmulator: boolean;
  /** Segundos que lleva encendido el proceso/dispositivo. */
  uptimeSeconds: number;
}

/** Lee toda la info del dispositivo desde el módulo nativo (llamadas síncronas). */
export function getDeviceInfo(): DeviceInfo {
  return {
    deviceName: NativeRepackDevice.getDeviceName(),
    systemName: NativeRepackDevice.getSystemName(),
    systemVersion: NativeRepackDevice.getSystemVersion(),
    modelId: NativeRepackDevice.getModelId(),
    isEmulator: NativeRepackDevice.isEmulator(),
    uptimeSeconds: NativeRepackDevice.getUptimeSeconds(),
  };
}

export { NativeRepackDevice };
