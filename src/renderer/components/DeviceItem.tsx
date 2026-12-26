import type { DeviceItemProps } from '../../shared/interfaces/DeviceItemProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function DeviceItem({ device, on, onSelect }: DeviceItemProps) {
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
                {on !== undefined && (
                    <span className={on ? 'dot on' : 'dot'} role="img" aria-label={on ? 'Ligado' : 'Desligado'} />
                )}
                <span className="chevron">
                    <Icon name="next" />
                </span>
            </Button>
        </li>
    );
}
