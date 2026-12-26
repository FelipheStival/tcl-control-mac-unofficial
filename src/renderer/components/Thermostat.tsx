import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { MAX_TEMPERATURE, MIN_TEMPERATURE } from '../../shared/constants/ac';
import type { ThermostatProps } from '../../shared/interfaces/ThermostatProps';

// the dial is an arc of 270 degrees that starts at the bottom left
const START = 135;
const SWEEP = 270;
const RADIUS = 80;
const RANGE = MAX_TEMPERATURE - MIN_TEMPERATURE;

const point = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return { x: 100 + RADIUS * Math.cos(radians), y: 100 + RADIUS * Math.sin(radians) };
};

const arc = (to: number) => {
    const a = point(START);
    const b = point(to);
    return `M ${a.x} ${a.y} A ${RADIUS} ${RADIUS} 0 ${to - START > 180 ? 1 : 0} 1 ${b.x} ${b.y}`;
};

/** Temperature for a point of the dial, measured from its centre. */
export function temperatureAt(x: number, y: number): number {
    let turned = ((Math.atan2(y, x) * 180) / Math.PI - START + 720) % 360;
    // inside the gap at the bottom: stick to the nearest end
    if (turned > SWEEP) turned = turned > (SWEEP + 360) / 2 ? 0 : SWEEP;
    return Math.round(MIN_TEMPERATURE + (turned / SWEEP) * RANGE);
}

export function Thermostat({ value, active, disabled, onChange, onHold }: ThermostatProps) {
    // what is being dragged; it is only sent when the finger is released
    const [draft, setDraft] = useState<number>();
    const shown = draft ?? value;
    const end = START + ((Math.min(Math.max(shown, MIN_TEMPERATURE), MAX_TEMPERATURE) - MIN_TEMPERATURE) / RANGE) * SWEEP;
    const knob = point(end);

    const change = (temperature: number) => {
        if (!disabled && temperature !== value && temperature >= MIN_TEMPERATURE && temperature <= MAX_TEMPERATURE) {
            onChange(temperature);
        }
    };

    const fromPointer = (event: PointerEvent<SVGSVGElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - box.left - box.width / 2;
        const y = event.clientY - box.top - box.height / 2;
        return { temperature: temperatureAt(x, y), distance: (Math.hypot(x, y) / box.width) * 200 };
    };

    const keyDown = (event: KeyboardEvent) => {
        const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        change(value + step);
    };

    return (
        <div className="dial">
            <svg
                viewBox="0 0 200 200"
                role="slider"
                tabIndex={0}
                aria-label="Temperatura"
                aria-valuemin={MIN_TEMPERATURE}
                aria-valuemax={MAX_TEMPERATURE}
                aria-valuenow={shown}
                aria-disabled={disabled}
                className={active ? 'on' : 'off'}
                onKeyDown={keyDown}
                onPointerDown={(event) => {
                    const { temperature, distance } = fromPointer(event);
                    // only the ring starts a drag
                    if (disabled || distance < RADIUS - 18 || distance > RADIUS + 18) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDraft(temperature);
                    onHold?.(true);
                }}
                onPointerMove={(event) => draft !== undefined && setDraft(fromPointer(event).temperature)}
                onPointerUp={() => {
                    if (draft === undefined) return;
                    setDraft(undefined);
                    onHold?.(false);
                    change(draft);
                }}
                onPointerCancel={() => {
                    setDraft(undefined);
                    onHold?.(false);
                }}
            >
                <path className="track" d={arc(START + SWEEP)} />
                {end > START && <path className="value" d={arc(end)} />}
                <circle className="knob" cx={knob.x} cy={knob.y} r="9" />
            </svg>
            <p className="temperature">{shown}°</p>
        </div>
    );
}
