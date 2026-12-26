import type { IconName } from '../../renderer/components/Icon';

export interface OptionButtonProps {
    icon: IconName;
    label: string;
    selected: boolean;
    disabled: boolean;
    onClick: () => void;
}
