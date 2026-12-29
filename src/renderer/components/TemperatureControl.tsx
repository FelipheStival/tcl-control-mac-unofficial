import { MAX_TEMPERATURE, MIN_TEMPERATURE, TEMPERATURE_DEBOUNCE_MS } from '../../shared/constants/ac';
import type { TemperatureControlProps } from '../interfaces/TemperatureControlProps';
import { AirConditioner } from './AirConditioner';
import { Button } from './Button';
import { Icon } from './Icon';
import { useDebouncedSend } from '../hooks/useDebouncedSend';

/** The unit, the temperature with its - and + buttons and the room temperature. */
export function TemperatureControl({ temperature, roomTemperature, mode, fan, active, disabled, onChange }: TemperatureControlProps) {
    const [shown, choose] = useDebouncedSend(temperature, onChange, TEMPERATURE_DEBOUNCE_MS);

    return (
        <div className="thermostat">
            <AirConditioner power={active} temperature={shown} mode={mode} fan={fan} />
            <div className="row">
                <Button
                    variant="round"
                    aria-label="Diminuir temperatura"
                    disabled={disabled || shown <= MIN_TEMPERATURE}
                    onClick={() => choose(shown - 1)}
                >
                    −
                </Button>
                <p className="temperature">{shown}°</p>
                <Button
                    variant="round"
                    aria-label="Aumentar temperatura"
                    disabled={disabled || shown >= MAX_TEMPERATURE}
                    onClick={() => choose(shown + 1)}
                >
                    +
                </Button>
            </div>
            {roomTemperature !== undefined && (
                <p className="glass room">
                    <Icon name="thermometer" />
                    <span>Ambiente {roomTemperature}°</span>
                </p>
            )}
        </div>
    );
}
