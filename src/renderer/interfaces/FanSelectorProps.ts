export interface FanSelectorProps {
    fan: number;
    sevenGears: boolean;
    disabled: boolean;
    onChange: (fan: number) => void;
}
