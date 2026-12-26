export interface ThermostatProps {
    value: number;
    active: boolean;
    disabled: boolean;
    onChange: (temperature: number) => void;
    // true while the ring is being dragged
    onHold?: (holding: boolean) => void;
}
