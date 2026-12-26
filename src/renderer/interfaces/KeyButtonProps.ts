import type { IconName } from '../components/Icon';
import type { TvKey } from '../../shared/interfaces/TvKey';

export interface KeyButtonProps {
    tvKey: TvKey;
    label: string;
    icon: IconName;
    onPress: (key: TvKey) => void;
    className?: string;
}
