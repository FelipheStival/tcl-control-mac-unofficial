// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Television } from '../src/renderer/components/Television';

afterEach(cleanup);

test('ligada tem imagem e corrente no cabo', () => {
    const { container } = render(<Television on />);

    expect(container.querySelector('.television.on .picture')).toBeTruthy();
    expect(container.querySelector('.current')).toBeTruthy();
});

test('desligada fica sem imagem e sem corrente', () => {
    const { container } = render(<Television on={false} />);

    expect(container.querySelector('.television.off')).toBeTruthy();
    expect(container.querySelector('.picture')).toBeNull();
    expect(container.querySelector('.current')).toBeNull();
});

test('o plugue e a tomada continuam no desenho, para poder ligar e desligar', () => {
    const { container, rerender } = render(<Television on={false} />);
    const plug = container.querySelector('.plug');
    expect(container.querySelector('.outlet')).toBeTruthy();

    rerender(<Television on />);

    expect(container.querySelector('.plug')).toBe(plug);
});
