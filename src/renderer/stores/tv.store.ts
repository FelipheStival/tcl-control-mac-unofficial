import { create } from 'zustand';
import type { TvState } from '../../shared/interfaces/TvState';

export const useTvStore = create<TvState>()((set) => ({
    tvs: [],
    selected: null,
    discover: async () => set({ tvs: await window.tv.discover() }),
    select: (selected) => set({ selected }),
}));
