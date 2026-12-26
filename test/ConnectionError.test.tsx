// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ConnectionError } from '../src/renderer/components/ConnectionError';

afterEach(cleanup);

test('mostra o ícone e a mensagem, e deixa tentar de novo', () => {
    const onRetry = vi.fn();
    const { container } = render(<ConnectionError message="Não foi possível conectar à TV" onRetry={onRetry} />);

    expect(screen.getByRole('alert').textContent).toBe('Não foi possível conectar à TV');
    expect(container.querySelector('svg')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalled();
});
