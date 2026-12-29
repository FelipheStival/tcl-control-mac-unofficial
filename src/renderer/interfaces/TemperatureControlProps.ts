import type { AcMode } from '../../shared/enums/AcMode';
import type { FanLevel } from '../../shared/enums/FanLevel';

export interface TemperatureControlProps {
    temperature: number;
    roomTemperature?: number;
    mode?: AcMode;
    fan?: FanLevel;
    active: boolean;
    disabled: boolean;
    // the chosen value stays on screen until this resolves
    onChange: (temperature: number) => Promise<void>;
}
