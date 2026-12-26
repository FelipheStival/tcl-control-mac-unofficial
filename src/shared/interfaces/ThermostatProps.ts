export interface ThermostatProps {
    value: number;
    active: boolean;
    disabled: boolean;
    onChange: (temperature: number) => void;
}
