// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Devices } from '../src/renderer/pages/Devices';
import { useDeviceStore } from '../src/renderer/stores/device.store';
import type { DeviceListResult } from '../src/shared/interfaces/DeviceListResult';

beforeEach(() => useDeviceStore.setState(useDeviceStore.getInitialState()));
afterEach(cleanup);

function monta(...results: DeviceListResult[]) {
    const listDevices = vi.fn<() => Promise<DeviceListResult>>();
    for (const result of results) listDevices.mockResolvedValueOnce(result);
    window.ac = { login: vi.fn(), listDevices };
    const onLogin = vi.fn();
    render(<Devices onLogin={onLogin} />);
    return { listDevices, onLogin };
}

test('mostra o nome e o tipo de cada ar-condicionado', async () => {
    monta({ ok: true, devices: [{ id: '1', name: 'Sala', type: 'Split AC' }] });

    expect(screen.getByText('Buscando aparelhos…')).toBeTruthy();
    expect(await screen.findByText('Sala')).toBeTruthy();
    expect(screen.getByText('Split AC')).toBeTruthy();
});

test('avisa quando a conta não tem ar-condicionado', async () => {
    monta({ ok: true, devices: [] });

    expect(await screen.findByText('Nenhum ar-condicionado na conta')).toBeTruthy();
});

test('mostra o erro e busca de novo quando pedido', async () => {
    const { listDevices } = monta(
        { ok: false, devices: [], error: 'Sem conexão com o servidor' },
        { ok: true, devices: [{ id: '1', name: 'Sala', type: 'Split AC' }] },
    );
    expect((await screen.findByRole('alert')).textContent).toBe('Sem conexão com o servidor');

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Sala')).toBeTruthy();
    expect(listDevices).toHaveBeenCalledTimes(2);
});

test('permite voltar ao login quando há erro', async () => {
    const { onLogin } = monta({ ok: false, devices: [], error: 'Sessão expirada: entre de novo' });

    fireEvent.click(await screen.findByRole('button', { name: 'Entrar de novo' }));

    expect(onLogin).toHaveBeenCalled();
});
