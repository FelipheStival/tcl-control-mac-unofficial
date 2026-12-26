// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Control } from '../src/renderer/pages/Control';
import type { AcStateResult } from '../src/shared/interfaces/AcStateResult';

afterEach(cleanup);

function monta(result: AcStateResult) {
    const readDevice = vi.fn(async () => result);
    window.ac = { login: vi.fn(), listDevices: vi.fn(), hasSession: vi.fn(), logout: vi.fn(), readDevice };
    const onBack = vi.fn();
    render(<Control device={{ id: '1', name: 'Sala', type: 'Split AC' }} onBack={onBack} />);
    return { readDevice, onBack };
}

test('mostra o estado atual do aparelho', async () => {
    const { readDevice } = monta({
        ok: true,
        state: { power: true, temperature: 23, roomTemperature: 27, mode: 1, fan: 'Auto' },
    });

    expect(await screen.findByText('23°')).toBeTruthy();
    expect(screen.getByText('Ligado')).toBeTruthy();
    expect(screen.getByText('Ambiente 27°')).toBeTruthy();
    expect(screen.getByText('Frio')).toBeTruthy();
    expect(screen.getByText('Ventilação Auto')).toBeTruthy();
    expect(readDevice).toHaveBeenCalledWith('1');
});

test('mostra o erro e deixa atualizar e voltar', async () => {
    const { readDevice, onBack } = monta({ ok: false, error: 'Sem conexão com o servidor' });
    expect((await screen.findByRole('alert')).textContent).toBe('Sem conexão com o servidor');

    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    await vi.waitFor(() => expect(readDevice).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(onBack).toHaveBeenCalled();
});
