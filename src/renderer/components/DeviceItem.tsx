import type { DeviceItemProps } from '../../shared/interfaces/DeviceItemProps';
import { Button } from './Button';

export function DeviceItem({ device, onSelect }: DeviceItemProps) {
    return (
        <li>
            <Button className="device" onClick={() => onSelect(device)}>
                <strong>{device.name}</strong>
                <small>{device.type}</small>
            </Button>
        </li>
    );
}
