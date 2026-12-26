import type { Tv } from '../../shared/interfaces/Tv';

export interface TvState {
    tvs: Tv[];
    selected: Tv | null;
    discover(): Promise<void>;
    remove(tvId: string): Promise<void>;
    select(tv: Tv | null): void;
}
