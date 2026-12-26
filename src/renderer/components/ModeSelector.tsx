import { MODE_NAMES } from '../../shared/constants/ac';
import type { ModeSelectorProps } from '../../shared/interfaces/ModeSelectorProps';
import type { IconName } from './Icon';
import { OptionButton } from './OptionButton';
import { Section } from './Section';

// same order as TCL's workMode
const ICONS: IconName[] = ['auto', 'cool', 'dry', 'wind', 'heat'];

export function ModeSelector({ mode, disabled, onChange }: ModeSelectorProps) {
    return (
        <Section title="Modo">
            {MODE_NAMES.map((name, value) => (
                <OptionButton
                    key={name}
                    icon={ICONS[value]!}
                    label={name}
                    selected={mode === value}
                    disabled={disabled}
                    onClick={() => onChange(value)}
                />
            ))}
        </Section>
    );
}
