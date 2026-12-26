import { MAX_TEMPERATURE, MIN_TEMPERATURE } from '../../shared/constants/ac';
import type { TemperatureControlProps } from '../../shared/interfaces/TemperatureControlProps';
import { Button } from './Button';
import { Icon } from './Icon';
import { Thermostat } from './Thermostat';

/** The dial with its - and + buttons and the room temperature. */
export function TemperatureControl({ temperature, roomTemperature, active, disabled, onChange }: TemperatureControlProps) {
    return (
        <div className="thermostat">
            <div className="row">
                <Button
                    variant="round"
                    aria-label="Diminuir temperatura"
                    disabled={disabled || temperature <= MIN_TEMPERATURE}
                    onClick={() => onChange(temperature - 1)}
                >
                    −
                </Button>
                <Thermostat value={temperature} active={active} disabled={disabled} onChange={onChange} />
                <Button
                    variant="round"
                    aria-label="Aumentar temperatura"
                    disabled={disabled || temperature >= MAX_TEMPERATURE}
                    onClick={() => onChange(temperature + 1)}
                >
                    +
                </Button>
            </div>
            {roomTemperature !== undefined && (
                <p className="room">
                    <Icon name="thermometer" />
                    <span>Ambiente {roomTemperature}°</span>
                </p>
            )}
        </div>
    );
}
