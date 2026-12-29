import type { CSSProperties } from 'react';
import { FanLevel } from '../../shared/enums/FanLevel';
import type { AirConditionerProps } from '../interfaces/AirConditionerProps';
import { Icon, type IconName } from './Icon';

// same order as TCL's workMode
const MODE_ICONS: IconName[] = ['auto', 'cool', 'dry', 'wind', 'heat'];

// seconds a streak takes to cross, by fan level: the stronger, the faster
const WIND_SECONDS = [1.4, 2.2, 1.9, 1.6, 1.4, 1.2, 1, 0.8];

// streaks fanning out from the vent, from the far left to the far right
const STREAKS = Array.from({ length: 15 }, (_, i) => {
    const side = i - 7;
    const x = 100 + side * 10;
    return {
        path: `M ${x} 2 q ${side * 2} 20 ${side * 7} ${46 - Math.abs(side)}`,
        width: i % 3 === 0 ? 2.4 : 1.5,
        // out of step with its neighbours
        delay: ((i * 7) % 15) / 15,
    };
});

// specks carried along by the air
const SPECKS = Array.from({ length: 7 }, (_, i) => ({
    x: 100 + (i - 3) * 22,
    drift: (i - 3) * 9,
    delay: ((i * 3) % 7) / 7,
}));

/** The drawing of the indoor unit; it blows while it is on. */
export function AirConditioner({ power, temperature, mode, fan = FanLevel.Auto }: AirConditionerProps) {
    const seconds = WIND_SECONDS[fan] ?? WIND_SECONDS[FanLevel.Auto]!;
    // the device may report a mode this app does not know
    const icon = mode === undefined ? undefined : MODE_ICONS[mode];

    return (
        <div
            className={`air-conditioner ${power ? 'on' : 'off'}`}
            style={{ '--wind-time': `${seconds}s` } as CSSProperties}
            aria-hidden="true"
        >
            <div className="glass unit">
                {power && (
                    <span className="display">
                        {icon && <Icon name={icon} />}
                        {temperature}
                    </span>
                )}
                <span className="vent">
                    <span className="flap" />
                </span>
            </div>
            <div className="airflow">
                {power && (
                    <svg className="wind" viewBox="0 0 200 52">
                        {/* the whole draught swings from side to side */}
                        <g className="swing">
                            {STREAKS.map(({ path, width, delay }) => (
                                <path
                                    key={path}
                                    d={path}
                                    pathLength="100"
                                    strokeWidth={width}
                                    style={{ animationDelay: `${-delay * seconds}s` }}
                                />
                            ))}
                            {SPECKS.map(({ x, drift, delay }) => (
                                <circle
                                    key={x}
                                    cx={x}
                                    cy="6"
                                    r="1.3"
                                    style={{ '--drift': `${drift}px`, animationDelay: `${-delay * seconds * 1.6}s` } as CSSProperties}
                                />
                            ))}
                        </g>
                    </svg>
                )}
            </div>
        </div>
    );
}
