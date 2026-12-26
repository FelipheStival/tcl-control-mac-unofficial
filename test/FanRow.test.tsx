// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { FanRow } from '../src/renderer/components/FanRow';

afterEach(cleanup);

// jsdom has no layout, so the scroll position is kept by hand
function monta() {
    const onClick = vi.fn();
    render(
        <FanRow selected={0}>
            <button onClick={onClick}>Alto</button>
        </FanRow>,
    );
    const button = screen.getByRole('button');
    const row = button.parentElement!;
    // jsdom refuses to capture a pointer that is not real
    row.setPointerCapture = vi.fn();
    let left = 100;
    Object.defineProperty(row, 'scrollLeft', { get: () => left, set: (value) => (left = value) });
    const pointer = (type: string, clientX: number, buttons = 1) =>
        fireEvent(button, new MouseEvent(type, { bubbles: true, clientX, button: 0, buttons }));
    return { onClick, button, row, pointer };
}

test('segurar e arrastar rola a fileira sem escolher a velocidade', () => {
    const { onClick, button, row, pointer } = monta();

    pointer('pointerdown', 200);
    pointer('pointermove', 140);
    pointer('pointerup', 140, 0);
    fireEvent.click(button);

    expect(row.scrollLeft).toBe(160);
    expect(onClick).not.toHaveBeenCalled();
});

test('um clique, mesmo tremido, escolhe a velocidade', () => {
    const { onClick, button, row, pointer } = monta();

    pointer('pointerdown', 200);
    pointer('pointermove', 198);
    pointer('pointerup', 198, 0);
    fireEvent.click(button);

    expect(row.scrollLeft).toBe(100);
    expect(onClick).toHaveBeenCalled();
});

test('passar o mouse sem segurar não rola', () => {
    const { row, pointer } = monta();

    pointer('pointermove', 50, 0);

    expect(row.scrollLeft).toBe(100);
});
