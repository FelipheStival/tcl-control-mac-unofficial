import type { TvKey } from '../../shared/enums/TvKey';

export interface TouchPadProps {
    onPress: (key: TvKey) => void;
}
