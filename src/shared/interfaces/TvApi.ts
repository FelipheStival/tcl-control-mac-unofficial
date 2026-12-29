import type { Tv } from './Tv';
import type { TvApp } from '../enums/TvApp';
import type { TvKey } from '../enums/TvKey';
import type { TvResult } from './TvResult';

export interface TvApi {
    saved(): Promise<Tv[]>;
    // the TVs answering on the network that were not added yet
    discover(): Promise<Tv[]>;
    add(tv: Tv): Promise<void>;
    remove(tvId: string): Promise<void>;
    open(tv: Tv): Promise<TvResult>;
    confirmCode(code: string): Promise<TvResult>;
    sendKey(key: TvKey): Promise<TvResult>;
    openApp(app: TvApp): Promise<TvResult>;
    // types in the field selected on the TV
    sendText(text: string): Promise<TvResult>;
    // undefined until the TV says it
    powered(): Promise<boolean | undefined>;
}
