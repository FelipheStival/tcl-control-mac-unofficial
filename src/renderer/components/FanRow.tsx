import { useEffect, useRef, type PointerEvent, type ReactNode, type WheelEvent } from 'react';

/** One row that scrolls sideways, keeping the selected button in sight. */
export function FanRow({ selected: level, children }: { selected: number; children: ReactNode }) {
    const row = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = row.current!;
        const selected = element.querySelector<HTMLElement>('[aria-pressed="true"]');
        if (!selected) return;
        const left = selected.offsetLeft - element.offsetLeft;
        element.scrollLeft = left - (element.clientWidth - selected.offsetWidth) / 2;
        // only when the speed changes, so it does not undo the user's scrolling
    }, [level]);

    // a mouse wheel only moves up and down; here it moves sideways
    const wheel = (event: WheelEvent<HTMLDivElement>) => {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY;
    };

    // holding the mouse button and dragging scrolls the row, as a finger would
    const drag = useRef<{ x: number; left: number; moved: boolean }>(undefined);

    const down = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return;
        drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
    };

    const move = (event: PointerEvent<HTMLDivElement>) => {
        const start = drag.current;
        if (!start || !(event.buttons & 1)) return;
        const distance = event.clientX - start.x;
        // a small shake is still a click
        if (!start.moved && Math.abs(distance) < 5) return;
        if (!start.moved) event.currentTarget.setPointerCapture?.(event.pointerId);
        start.moved = true;
        event.currentTarget.scrollLeft = start.left - distance;
    };

    return (
        <div
            className="scroller"
            ref={row}
            onWheel={wheel}
            onPointerDown={down}
            onPointerMove={move}
            onClickCapture={(event) => {
                // the click that ends a drag must not choose a speed
                if (drag.current?.moved) event.stopPropagation();
                drag.current = undefined;
            }}
        >
            {children}
        </div>
    );
}
