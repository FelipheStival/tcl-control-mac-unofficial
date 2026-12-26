import { create } from 'zustand';
import type { AuthState } from '../../shared/interfaces/AuthState';

// only what the screens need; the token stays in the main process
export const useAuthStore = create<AuthState>()((set) => ({
    connected: false,
    checking: true,
    setConnected: (connected) => set({ connected }),
    restore: async () => {
        const connected = await window.ac.hasSession().catch(() => false);
        set({ connected, checking: false });
    },
    logout: async () => {
        await window.ac.logout();
        set({ connected: false });
    },
}));
