import type { Device } from './Device';

export interface DeviceItemProps {
    device: Device;
    onSelect: (device: Device) => void;
}
