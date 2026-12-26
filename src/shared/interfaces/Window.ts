import type { AcApi } from './AcApi';
import type { TvApi } from './TvApi';

declare global {
    interface Window {
        ac: AcApi;
        tv: TvApi;
    }
}
