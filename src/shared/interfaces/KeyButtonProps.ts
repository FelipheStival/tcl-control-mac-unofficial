import type { IconName } from '../../renderer/components/Icon';
import type { TvKey } from './TvKey';

export interface KeyButtonProps {
    tvKey: TvKey;
    label: string;
    icon: IconName;
    onPress: (key: TvKey) => void;
    className?: string;
}
