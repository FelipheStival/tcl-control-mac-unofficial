import type { IconName } from '../components/Icon';

export interface OptionButtonProps {
    icon: IconName;
    label: string;
    selected: boolean;
    disabled: boolean;
    onClick: () => void;
}
