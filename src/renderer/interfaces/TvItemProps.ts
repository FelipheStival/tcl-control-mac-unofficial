import type { Tv } from '../../shared/interfaces/Tv';

export interface TvItemProps {
    tv: Tv;
    onSelect: (tv: Tv) => void;
    // shows the trash button
    onRemove?: (tv: Tv) => void;
}
