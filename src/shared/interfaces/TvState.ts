import type { Tv } from './Tv';

export interface TvState {
    tvs: Tv[];
    selected: Tv | null;
    discover(): Promise<void>;
    remove(tvId: string): Promise<void>;
    select(tv: Tv | null): void;
}
