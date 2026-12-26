import type { Tv } from './Tv';

export interface TvItemProps {
    tv: Tv;
    onSelect: (tv: Tv) => void;
}
