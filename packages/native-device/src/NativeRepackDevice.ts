/**
 * Spec del TurboModule `NativeRepackDevice` (módulo nativo propio).
 *
 * Codegen lee este archivo (por su nombre `Native*.ts`) y genera el binding
 * nativo: la interfaz/protocolo que la implementación iOS debe cumplir.
 *
 * Métodos SÍNCRONOS que devuelven primitivos (string/number/boolean): el puente
 * JSI de la New Architecture permite llamadas síncronas directas, sin promesas.
 */
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  getDeviceName(): string;
  getSystemName(): string;
  getSystemVersion(): string;
  getModelId(): string;
  isEmulator(): boolean;
  getUptimeSeconds(): number;
}

// getEnforcing lanza si el módulo nativo no está registrado en el binario.
// Lo registra el HOST (donde vive el código nativo); los dominios solo llaman.
export default TurboModuleRegistry.getEnforcing<Spec>('NativeRepackDevice');
