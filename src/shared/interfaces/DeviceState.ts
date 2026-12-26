import type { Device } from './Device';

export interface DeviceState {
    devices: Device[];
    loading: boolean;
    error: string;
    load(): Promise<void>;
}
