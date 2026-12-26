import type { Device } from '../../shared/interfaces/Device';

export interface DeviceItemProps {
    device: Device;
    on?: boolean;
    // shows the trash button
    onRemove?: (device: Device) => void;
    onSelect: (device: Device) => void;
}
