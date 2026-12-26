import type { Device } from './Device';

export interface DeviceListResult {
    ok: boolean;
    devices: Device[];
    error?: string;
}
