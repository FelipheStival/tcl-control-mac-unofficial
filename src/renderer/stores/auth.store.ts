import { create } from 'zustand';
import type { AuthState } from '../../shared/interfaces/AuthState';

// only what the screens need; the token stays in the main process
export const useAuthStore = create<AuthState>()((set) => ({
    connected: false,
    setConnected: (connected) => set({ connected }),
}));
