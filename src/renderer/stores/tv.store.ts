import { create } from 'zustand';
import type { TvState } from '../../shared/interfaces/TvState';

export const useTvStore = create<TvState>()((set) => ({
    tvs: [],
    selected: null,
    discover: async () => {
        // the saved ones show while the network is searched
        const saved = await window.tv.saved();
        if (saved.length) set({ tvs: saved });
        set({ tvs: await window.tv.discover() });
    },
    select: (selected) => set({ selected }),
}));
