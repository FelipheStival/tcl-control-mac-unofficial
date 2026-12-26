export interface TemperatureControlProps {
    temperature: number;
    roomTemperature?: number;
    active: boolean;
    disabled: boolean;
    // the chosen value stays on screen until this resolves
    onChange: (temperature: number) => Promise<void>;
}
