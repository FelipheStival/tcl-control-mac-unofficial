import type { Device } from './Device';

export interface DeviceItemProps {
    device: Device;
    on?: boolean;
    onSelect: (device: Device) => void;
}
