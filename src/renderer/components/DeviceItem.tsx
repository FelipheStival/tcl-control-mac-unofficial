import type { DeviceItemProps } from '../../shared/interfaces/DeviceItemProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function DeviceItem({ device, onSelect }: DeviceItemProps) {
    return (
        <li>
            <Button className="glass device" onClick={() => onSelect(device)}>
                <span className="badge">
                    <Icon name="device" />
                </span>
                <span className="name">
                    <strong>{device.name}</strong>
                    <small>{device.type}</small>
                </span>
                <span className="chevron">
                    <Icon name="next" />
                </span>
            </Button>
        </li>
    );
}
