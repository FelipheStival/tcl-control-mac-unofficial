import type { Device } from './Device';

export interface DeviceState {
    devices: Device[];
    loading: boolean;
    error: string;
    selected: Device | null;
    select(device: Device | null): void;
    load(): Promise<void>;
}
