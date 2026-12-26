// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { EmptyState } from '../src/renderer/components/EmptyState';

afterEach(cleanup);

test('mostra o ícone, a mensagem e a ação, quando há uma', () => {
    const { container } = render(
        <EmptyState message="Nada por aqui">
            <button>Buscar de novo</button>
        </EmptyState>,
    );

    expect(screen.getByText('Nada por aqui')).toBeTruthy();
    expect(container.querySelector('svg')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buscar de novo' })).toBeTruthy();
    // it is not an error
    expect(screen.queryByRole('alert')).toBeNull();
});
