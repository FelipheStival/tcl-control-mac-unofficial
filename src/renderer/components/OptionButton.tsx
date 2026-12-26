import type { OptionButtonProps } from '../../shared/interfaces/OptionButtonProps';
import { Button } from './Button';
import { Icon } from './Icon';

export function OptionButton({ icon, label, selected, disabled, onClick }: OptionButtonProps) {
    return (
        <Button disabled={disabled} aria-pressed={selected} onClick={onClick}>
            <Icon name={icon} />
            {label}
        </Button>
    );
}
