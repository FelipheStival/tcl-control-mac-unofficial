// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { temperatureAt, Thermostat } from '../src/renderer/components/Thermostat';

afterEach(cleanup);

// points around a dial centred on (0, 0); y grows downwards, as on screen
test.each([
    ['embaixo à esquerda é o mínimo', -1, 1, 16],
    ['em cima é o meio', 0, -1, 24],
    ['embaixo à direita é o máximo', 1, 1, 31],
    ['na abertura, do lado esquerdo, fica no mínimo', -0.1, 1, 16],
    ['na abertura, do lado direito, fica no máximo', 0.1, 1, 31],
])('%s', (_name, x, y, temperature) => {
    expect(temperatureAt(x, y)).toBe(temperature);
});

function monta(value: number, disabled = false) {
    const onChange = vi.fn();
    render(<Thermostat value={value} active disabled={disabled} onChange={onChange} />);
    return { onChange, dial: screen.getByRole('slider', { name: 'Temperatura' }) };
}

test('informa a temperatura e os limites', () => {
    const { dial } = monta(21);

    expect(dial.getAttribute('aria-valuenow')).toBe('21');
    expect(dial.getAttribute('aria-valuemin')).toBe('16');
    expect(dial.getAttribute('aria-valuemax')).toBe('31');
    expect(screen.getByText('21°')).toBeTruthy();
});

test.each([
    ['ArrowUp', 22],
    ['ArrowRight', 22],
    ['ArrowDown', 20],
    ['ArrowLeft', 20],
])('a tecla %s muda para %s', (key, temperature) => {
    const { onChange, dial } = monta(21);

    fireEvent.keyDown(dial, { key });

    expect(onChange).toHaveBeenCalledWith(temperature);
});

test('não muda além do limite nem enquanto está ocupado', () => {
    const top = monta(31);
    fireEvent.keyDown(top.dial, { key: 'ArrowUp' });
    expect(top.onChange).not.toHaveBeenCalled();
    cleanup();

    const busy = monta(21, true);
    fireEvent.keyDown(busy.dial, { key: 'ArrowUp' });
    expect(busy.onChange).not.toHaveBeenCalled();
});
