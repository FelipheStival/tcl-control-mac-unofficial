import { useEffect, useRef, type ReactNode, type WheelEvent } from 'react';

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

    return (
        <div className="scroller" ref={row} onWheel={wheel}>
            {children}
        </div>
    );
}
