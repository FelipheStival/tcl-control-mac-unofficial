// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { AddDevice } from '../src/renderer/pages/AddDevice';
import type { DeviceListResult } from '../src/shared/interfaces/DeviceListResult';

afterEach(cleanup);

const device = { id: '1', name: 'Sala', type: 'Split AC' };
const tv = { id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' };

function monta(result: DeviceListResult, tvs: (typeof tv)[] = []) {
    const searchDevices = vi.fn(async () => result);
    const addDevice = vi.fn(async () => {});
    const add = vi.fn(async () => {});
    window.ac = { login: vi.fn(), listDevices: vi.fn(), searchDevices, addDevice, removeDevice: vi.fn(), hasSession: vi.fn(), logout: vi.fn(), readDevice: vi.fn(), sendDevice: vi.fn() };
    window.tv = { saved: vi.fn(), add, remove: vi.fn(), discover: vi.fn(async () => tvs), open: vi.fn(), confirmCode: vi.fn(), sendKey: vi.fn(), openApp: vi.fn(), sendText: vi.fn(), powered: vi.fn() };
    const onBack = vi.fn();
    render(<AddDevice onBack={onBack} />);
    return { searchDevices, addDevice, add, onBack };
}

async function choose(name: RegExp) {
    fireEvent.click(await screen.findByRole('button', { name }));
    return screen.getByRole('alertdialog', { name: 'Deseja adicionar o aparelho à lista?' });
}

test('mostra os ares e as TVs que ainda não estão na lista', async () => {
    monta({ ok: true, devices: [device] }, [tv]);

    expect(screen.getByRole('status', { name: 'Procurando aparelhos' })).toBeTruthy();
    expect(await screen.findByText('Sala')).toBeTruthy();
    expect(await screen.findByText('TV Quarto')).toBeTruthy();
    await vi.waitFor(() => expect(screen.queryByRole('status')).toBeNull());
});

test('adiciona o ar depois da confirmação e volta para a lista', async () => {
    const { addDevice, onBack } = monta({ ok: true, devices: [device] });

    const dialog = await choose(/Sala/);
    expect(addDevice).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Adicionar' }));

    await vi.waitFor(() => expect(onBack).toHaveBeenCalled());
    expect(addDevice).toHaveBeenCalledWith(device);
});

test('adiciona a TV depois da confirmação', async () => {
    const { add, onBack } = monta({ ok: true, devices: [] }, [tv]);

    const dialog = await choose(/TV Quarto/);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Adicionar' }));

    await vi.waitFor(() => expect(onBack).toHaveBeenCalled());
    expect(add).toHaveBeenCalledWith(tv);
});

test('cancelar não adiciona nada', async () => {
    const { addDevice, onBack } = monta({ ok: true, devices: [device] });

    await choose(/Sala/);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(addDevice).not.toHaveBeenCalled();
    expect(onBack).not.toHaveBeenCalled();
});

test('avisa quando não há nada novo e deixa buscar de novo', async () => {
    const { searchDevices } = monta({ ok: true, devices: [] });

    expect(await screen.findByText('Nenhum aparelho novo encontrado')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Buscar de novo' }));

    await vi.waitFor(() => expect(searchDevices).toHaveBeenCalledTimes(2));
});

test('mostra o erro da nuvem sem esconder as TVs', async () => {
    monta({ ok: false, devices: [], error: 'Sem conexão com o servidor' }, [tv]);

    expect((await screen.findByRole('alert')).textContent).toBe('Sem conexão com o servidor');
    expect(await screen.findByText('TV Quarto')).toBeTruthy();
});
