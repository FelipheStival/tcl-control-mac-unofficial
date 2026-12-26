import type { TvItemProps } from '../../shared/interfaces/TvItemProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function TvItem({ tv, onSelect }: TvItemProps) {
    return (
        <li>
            <Button className="glass device" onClick={() => onSelect(tv)}>
                <span className="badge">
                    <Icon name="tv" />
                </span>
                <span className="name">
                    <strong>{tv.name}</strong>
                    <small>Google TV</small>
                </span>
                <span className="chevron">
                    <Icon name="next" />
                </span>
            </Button>
        </li>
    );
}
