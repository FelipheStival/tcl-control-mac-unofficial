import type { KeyButtonProps } from '../../shared/interfaces/KeyButtonProps';
import { Button } from './Button';
import { Icon } from './Icon';

/** A round button of the TV remote. */
export function KeyButton({ tvKey, label, icon, onPress, className }: KeyButtonProps) {
    return (
        <Button variant="round" className={className} aria-label={label} title={label} onClick={() => onPress(tvKey)}>
            <Icon name={icon} />
        </Button>
    );
}
