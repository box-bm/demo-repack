/**
 * Sesión del usuario — estado transversal de identidad.
 *
 * En un super-app real, la sesión la establece el dominio de Onboarding/Login y
 * la consumen todos los demás (Catálogo para personalizar, Cuenta para el
 * perfil, etc.). Aquí va una versión mínima con un usuario "entrenador".
 *
 * El dominio Cuenta es su superficie de gestión; el contrato vive en commons
 * porque es cross-domain. Singleton MF.
 */
import { create } from 'zustand';

export interface User {
  name: string;
  /** Nivel/plan del usuario (analogía de "suscripción"). */
  tier: 'novato' | 'entrenador' | 'maestro';
}

interface SessionState {
  user: User;
  setUser: (user: Partial<User>) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  user: { name: 'Entrenador', tier: 'entrenador' },
  setUser: (patch) => set((s) => ({ user: { ...s.user, ...patch } })),
}));
