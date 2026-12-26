import { useEffect, useRef, useState } from 'react';

/**
 * Keeps a chosen value on screen and sends it only after it stops changing.
 * Returns the value to show, a setter, and a way to pause while it is held.
 */
export function useDebouncedSend(value: number, send: (value: number) => Promise<void>, delay: number) {
    const [pending, setPending] = useState<number>();
    const [held, setHeld] = useState(false);
    // chosen but not sent yet, and the latest props, for the timer and for unmounting
    const unsent = useRef<number>(undefined);
    const latest = useRef({ value, send });
    latest.current = { value, send };

    const flush = async () => {
        const next = unsent.current;
        if (next === undefined) return;
        unsent.current = undefined;
        if (next !== latest.current.value) await latest.current.send(next);
        // something newer may have been chosen while this one was being sent
        if (unsent.current === undefined) setPending(undefined);
    };

    useEffect(() => {
        if (pending === undefined || held) return;
        const timer = setTimeout(flush, delay);
        return () => clearTimeout(timer);
    }, [pending, held, delay]);

    // leaving the screen must not lose the choice
    useEffect(() => () => void flush(), []);

    const choose = (next: number) => {
        unsent.current = next;
        setPending(next);
    };

    return [pending ?? value, choose, setHeld] as const;
}
