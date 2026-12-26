import type { AcState } from './AcState';

export interface AcStateResult {
    ok: boolean;
    state?: AcState;
    error?: string;
    // the user must sign in again
    expired?: boolean;
}
