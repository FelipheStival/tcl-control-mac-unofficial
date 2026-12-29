import type { OptionButtonProps } from '../interfaces/OptionButtonProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function OptionButton({ icon, label, name, selected, disabled, onClick }: OptionButtonProps) {
    return (
        <Button aria-label={name} title={name} disabled={disabled} aria-pressed={selected} onClick={onClick}>
            {typeof icon === 'string' ? <Icon name={icon} /> : icon}
            {label}
        </Button>
    );
}
