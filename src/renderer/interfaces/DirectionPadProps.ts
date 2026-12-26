import type { TvKey } from '../../shared/enums/TvKey';

export interface DirectionPadProps {
    onPress: (key: TvKey) => void;
}
