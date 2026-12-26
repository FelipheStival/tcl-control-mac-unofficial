import type { AcApi } from '../../shared/interfaces/AcApi';
import type { TvApi } from '../../shared/interfaces/TvApi';

declare global {
    interface Window {
        ac: AcApi;
        tv: TvApi;
    }
}
