import { FAN_NAMES, GEAR_NAMES } from '../../shared/constants/ac';
import type { FanSelectorProps } from '../../shared/interfaces/FanSelectorProps';
import { FanRow } from './FanRow';
import type { IconName } from './Icon';
import { OptionButton } from './OptionButton';
import { Section } from './Section';

// same order as FAN_NAMES and GEAR_NAMES
const FAN_ICONS: IconName[] = ['auto', 'mute', 'level1', 'level2', 'level3', 'level4', 'level5', 'turbo'];
const GEAR_ICONS: IconName[] = ['auto', 'level1', 'level2', 'level3', 'level4', 'level5', 'level6', 'turbo'];

export function FanSelector({ fan, sevenGears, disabled, onChange }: FanSelectorProps) {
    const names = sevenGears ? GEAR_NAMES : FAN_NAMES;
    const icons = sevenGears ? GEAR_ICONS : FAN_ICONS;

    return (
        <Section title="Ventilação">
            <FanRow selected={fan}>
                {names.map((name, value) => (
                    <OptionButton
                        key={name}
                        icon={icons[value]!}
                        label={name}
                        selected={fan === value}
                        disabled={disabled}
                        onClick={() => onChange(value)}
                    />
                ))}
            </FanRow>
        </Section>
    );
}
