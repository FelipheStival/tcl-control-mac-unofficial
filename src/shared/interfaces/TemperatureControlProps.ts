export interface TemperatureControlProps {
    temperature: number;
    roomTemperature?: number;
    active: boolean;
    disabled: boolean;
    onChange: (temperature: number) => void;
}
