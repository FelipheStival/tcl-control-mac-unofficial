import type { TvItemProps } from '../../shared/interfaces/TvItemProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function TvItem({ tv, onSelect, onRemove }: TvItemProps) {
    return (
        <li className={onRemove ? 'removable' : undefined}>
            <Button className="glass device" onClick={() => onSelect(tv)}>
                <span className="badge">
                    <Icon name="tv" />
                </span>
                <span className="name">
                    <strong>{tv.name}</strong>
                    <small>Google TV</small>
                </span>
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
                    aria-label={`Remover ${tv.name}`}
                    title="Remover"
                    onClick={() => onRemove(tv)}
                >
                    <Icon name="remove" />
                </Button>
            )}
        </li>
    );
}
