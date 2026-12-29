import type { AcMode } from '../../shared/enums/AcMode';
import type { FanLevel } from '../../shared/enums/FanLevel';

export interface AirConditionerProps {
    power: boolean;
    temperature: number;
    mode?: AcMode;
    fan?: FanLevel;
}
