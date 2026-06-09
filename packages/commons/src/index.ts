/**
 * Punto de entrada de `@demo/commons` (la plataforma compartida).
 *
 * Es el paquete que el host y todos los dominios comparten como singleton de
 * Module Federation. Contiene lo TRANSVERSAL: contratos de datos, cliente de
 * endpoints, event bus inter-dominio, sesión, equipo y el servicio de storage.
 * El design system NO vive aquí — está en `@demo/ui`.
 */
export * from './types';
export * from './api';
export * from './bus';
export * from './session';
export * from './storage';
export * from './team';
