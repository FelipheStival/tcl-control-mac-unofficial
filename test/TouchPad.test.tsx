// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { TouchPad } from '../src/renderer/components/TouchPad';
import { TvKey } from '../src/shared/enums/TvKey';

afterEach(cleanup);

function monta() {
    const onPress = vi.fn();
    render(<TouchPad onPress={onPress} />);
    const pad = screen.getByRole('application', { name: 'Área de toque' });
    // jsdom has no PointerEvent, nor a real pointer to capture
    pad.setPointerCapture = () => {};
    const pointer = (type: string, x: number, y: number) =>
        fireEvent(pad, new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 }));
    const sent = () => onPress.mock.calls.map(([key]) => key);
    return { pad, pointer, sent };
}

test.each([
    ['um clique', 3, 2, [TvKey.Ok]],
    ['arrastar para a direita', 45, 5, [TvKey.Right]],
    ['arrastar para a esquerda', -45, 5, [TvKey.Left]],
    ['arrastar para cima', 5, -45, [TvKey.Up]],
    ['arrastar para baixo', 5, 45, [TvKey.Down]],
    ['um arrasto longo anda várias vezes', 125, 0, [TvKey.Right, TvKey.Right, TvKey.Right]],
    ['um arrasto curto demais não faz nada', 25, 0, []],
])('%s', (_name, x, y, keys) => {
    const { pointer, sent } = monta();

    pointer('pointerdown', 100, 100);
    pointer('pointermove', 100 + x, 100 + y);
    pointer('pointerup', 100 + x, 100 + y);

    expect(sent()).toEqual(keys);
});

test('o ponteiro passando sem clicar não envia nada', () => {
    const { pointer, sent } = monta();

    pointer('pointermove', 0, 0);
    pointer('pointermove', 200, 0);
    pointer('pointerup', 200, 0);

    expect(sent()).toEqual([]);
});

test.each([
    ['ArrowUp', TvKey.Up],
    ['ArrowDown', TvKey.Down],
    ['ArrowLeft', TvKey.Left],
    ['ArrowRight', TvKey.Right],
    ['Enter', TvKey.Ok],
])('com a área selecionada, a tecla %s do Mac também funciona', (key, tvKey) => {
    const { pad, sent } = monta();

    fireEvent.keyDown(pad, { key });

    expect(sent()).toEqual([tvKey]);
});
