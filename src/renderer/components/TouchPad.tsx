import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { TvKey } from '../../shared/enums/TvKey';
import type { TouchPadProps } from '../interfaces/TouchPadProps';
import { Icon } from './Icon';

// how far the pointer drags for one arrow, and how little it may shake in a click
const STEP = 36;
const CLICK = 10;

const KEYS: Record<string, TvKey> = {
    ArrowUp: TvKey.Up,
    ArrowDown: TvKey.Down,
    ArrowLeft: TvKey.Left,
    ArrowRight: TvKey.Right,
    Enter: TvKey.Ok,
};

/** Drag to move on the TV, click for OK. */
export function TouchPad({ onPress }: TouchPadProps) {
    // where the next step is counted from, while the button is down
    const drag = useRef<{ x: number; y: number; moved: boolean }>(undefined);

    const move = (event: PointerEvent) => {
        const start = drag.current;
        if (!start) return;
        const x = event.clientX - start.x;
        const y = event.clientY - start.y;
        if (Math.hypot(x, y) > CLICK) start.moved = true;

        const sideways = Math.abs(x) > Math.abs(y);
        const distance = sideways ? x : y;
        const key = sideways ? (x > 0 ? TvKey.Right : TvKey.Left) : y > 0 ? TvKey.Down : TvKey.Up;
        const steps = Math.floor(Math.abs(distance) / STEP);
        if (!steps) return;
        for (let i = 0; i < steps; i++) onPress(key);
        // what was left over counts for the next step
        const used = Math.sign(distance) * steps * STEP;
        start.x = sideways ? start.x + used : event.clientX;
        start.y = sideways ? event.clientY : start.y + used;
    };

    const keyDown = (event: KeyboardEvent) => {
        const key = KEYS[event.key];
        if (key === undefined) return;
        event.preventDefault();
        onPress(key);
    };

    return (
        <div
            className="glass touchpad"
            role="application"
            aria-label="Área de toque"
            tabIndex={0}
            onKeyDown={keyDown}
            onPointerDown={(event) => {
                if (event.button !== 0) return;
                // keeps the drag when the pointer leaves the area
                event.currentTarget.setPointerCapture?.(event.pointerId);
                drag.current = { x: event.clientX, y: event.clientY, moved: false };
            }}
            onPointerMove={move}
            onPointerUp={() => {
                if (drag.current && !drag.current.moved) onPress(TvKey.Ok);
                drag.current = undefined;
            }}
            onPointerCancel={() => (drag.current = undefined)}
        >
            <span className="hint up">
                <Icon name="up" />
            </span>
            <span className="hint left">
                <Icon name="left" />
            </span>
            <p>
                Arraste para navegar
                <br />
                Clique para OK
            </p>
            <span className="hint right">
                <Icon name="next" />
            </span>
            <span className="hint down">
                <Icon name="down" />
            </span>
        </div>
    );
}
