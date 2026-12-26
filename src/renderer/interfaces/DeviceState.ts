import type { Device } from '../../shared/interfaces/Device';

export interface DeviceState {
    devices: Device[];
    loading: boolean;
    selected: Device | null;
    select(device: Device | null): void;
    load(): Promise<void>;
    remove(deviceId: string): Promise<void>;
    // by device id; a device that could not be read is absent
    power: Record<string, boolean>;
    loadPower(): Promise<void>;
}
