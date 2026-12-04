import { create } from 'zustand';
import {
  clearSession,
  createSession,
  loadSession,
  saveSession,
  type Profile,
  type Session,
} from './core';

interface AuthState {
  session: Session | null;
  signIn: (profile: Profile, remember: boolean) => boolean;
  signOut: () => boolean;
  synchronize: () => void;
}
export const useAuthStore = create<AuthState>((set) => ({
  session: loadSession(),
  signIn: (profile, remember) => {
    const session = createSession(profile);
    const saved = saveSession(session, remember);
    set({ session });
    return saved;
  },
  signOut: () => {
    const cleared = clearSession();
    set({ session: null });
    return cleared;
  },
  synchronize: () => {
    set({ session: loadSession() });
  },
}));
