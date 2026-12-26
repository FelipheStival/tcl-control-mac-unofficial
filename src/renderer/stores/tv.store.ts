import { create } from 'zustand';
import type { TvState } from '../../shared/interfaces/TvState';

export const useTvStore = create<TvState>()((set) => ({
    tvs: [],
    selected: null,
    discover: async () => {
        set({ tvs: await window.tv.saved() });
        // searching updates the address of the added TVs
        await window.tv.discover();
        set({ tvs: await window.tv.saved() });
    },
    remove: async (tvId) => {
        await window.tv.remove(tvId);
        set({ tvs: await window.tv.saved() });
    },
    select: (selected) => set({ selected }),
}));
