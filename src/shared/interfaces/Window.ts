import type { AcApi } from './AcApi';

declare global {
    interface Window {
        ac: AcApi;
    }
}
