import type { DeviceItemProps } from '../../shared/interfaces/DeviceItemProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function DeviceItem({ device, on, onSelect, onRemove }: DeviceItemProps) {
    return (
        <li className={onRemove ? 'removable' : undefined}>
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
                {!onRemove && (
                    <span className="chevron">
                        <Icon name="next" />
                    </span>
                )}
            </Button>
            {onRemove && (
                <Button
                    variant="round"
                    className="trash"
                    aria-label={`Remover ${device.name}`}
                    title="Remover"
                    onClick={() => onRemove(device)}
                >
                    <Icon name="remove" />
                </Button>
            )}
        </li>
    );
}
