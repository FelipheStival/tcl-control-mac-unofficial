import { MAX_TEMPERATURE, MIN_TEMPERATURE, TEMPERATURE_DEBOUNCE_MS } from '../../shared/constants/ac';
import type { TemperatureControlProps } from '../../shared/interfaces/TemperatureControlProps';
import { Button } from './Button';
import { Icon } from './Icon';
import { Thermostat } from './Thermostat';
import { useDebouncedSend } from '../hooks/useDebouncedSend';

/** The dial with its - and + buttons and the room temperature. */
export function TemperatureControl({ temperature, roomTemperature, active, disabled, onChange }: TemperatureControlProps) {
    const [shown, choose, hold] = useDebouncedSend(temperature, onChange, TEMPERATURE_DEBOUNCE_MS);

    return (
        <div className="thermostat">
            <div className="row">
                <Button
                    variant="round"
                    aria-label="Diminuir temperatura"
                    disabled={disabled || shown <= MIN_TEMPERATURE}
                    onClick={() => choose(shown - 1)}
                >
                    −
                </Button>
                <Thermostat value={shown} active={active} disabled={disabled} onChange={choose} onHold={hold} />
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
