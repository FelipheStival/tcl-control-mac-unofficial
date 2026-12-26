import type { Tv } from './Tv';
import type { TvKey } from './TvKey';
import type { TvResult } from './TvResult';

export interface TvApi {
    discover(): Promise<Tv[]>;
    open(tv: Tv): Promise<TvResult>;
    confirmCode(code: string): Promise<TvResult>;
    sendKey(key: TvKey): Promise<TvResult>;
}
