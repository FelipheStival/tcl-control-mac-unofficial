import type { Device } from './Device';

export interface DeviceListResult {
    ok: boolean;
    devices: Device[];
    error?: string;
    // the user must sign in again
    expired?: boolean;
}
