import type { AcState } from './AcState';

export interface AcStateResult {
    ok: boolean;
    state?: AcState;
    error?: string;
}
