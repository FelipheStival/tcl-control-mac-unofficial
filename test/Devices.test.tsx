// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Devices } from '../src/renderer/pages/Devices';
import { useTvStore } from '../src/renderer/stores/tv.store';
import { useDeviceStore } from '../src/renderer/stores/device.store';
import type { DeviceListResult } from '../src/shared/interfaces/DeviceListResult';

// which devices answer as on or off; any other one fails to be read
let powered: Record<string, boolean> = {};
let saved: { id: string; name: string; host: string }[] = [];

beforeEach(() => {
    powered = {};
    saved = [];
    useTvStore.setState(useTvStore.getInitialState());
    useDeviceStore.setState(useDeviceStore.getInitialState());
});
afterEach(cleanup);

function monta(...results: DeviceListResult[]) {
    const readDevice = vi.fn(async (id: string) =>
        id in powered ? { ok: true, state: { power: powered[id] } } : { ok: false, error: 'x' },
    );
    const listDevices = vi.fn<() => Promise<DeviceListResult>>();
    for (const result of results) listDevices.mockResolvedValueOnce(result);
    window.ac = { login: vi.fn(), listDevices, searchDevices: vi.fn(), addDevice: vi.fn(), removeDevice: vi.fn(), hasSession: vi.fn(), logout: vi.fn(), readDevice, sendDevice: vi.fn() };
    window.tv = { saved: vi.fn(async () => saved), add: vi.fn(), remove: vi.fn(), discover: vi.fn(async () => []), open: vi.fn(), confirmCode: vi.fn(), sendKey: vi.fn(), openApp: vi.fn(), sendText: vi.fn(), powered: vi.fn() };
    const onLogout = vi.fn();
    const onAdd = vi.fn();
    render(<Devices onLogout={onLogout} onAdd={onAdd} />);
    return { listDevices, onLogout, onAdd, readDevice };
}

test('mostra o nome e o tipo de cada aparelho da lista', async () => {
    saved = [{ id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' }];
    monta({ ok: true, devices: [{ id: '1', name: 'Sala', type: 'Split AC' }] });

    expect(await screen.findByText('Sala')).toBeTruthy();
    expect(screen.getByText('Split AC')).toBeTruthy();
    expect(await screen.findByText('TV Quarto')).toBeTruthy();
});

test('com a lista vazia, explica como adicionar', async () => {
    monta({ ok: true, devices: [] });

    expect(await screen.findByText('Nenhum aparelho na lista. Toque em + para adicionar')).toBeTruthy();
});

test('o botão + abre a tela de adicionar, no lugar do atualizar', async () => {
    const { onAdd } = monta({ ok: true, devices: [] });

    fireEvent.click(await screen.findByRole('button', { name: 'Adicionar aparelho' }));

    expect(onAdd).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull();
});

async function askToLeave() {
    const fakes = monta({ ok: true, devices: [] });
    await screen.findByText(/Nenhum aparelho na lista/);
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Sair da conta?' });
    return { ...fakes, dialog };
}

test('Sair pede confirmação antes de sair', async () => {
    const { onLogout, dialog } = await askToLeave();
    expect(onLogout).not.toHaveBeenCalled();
    // the safe choice has the focus
    expect(document.activeElement?.textContent).toBe('Cancelar');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Sair' }));

    expect(onLogout).toHaveBeenCalledTimes(1);
});

test.each([
    ['o botão Cancelar', () => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))],
    ['a tecla Esc', () => fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })],
])('%s fecha a confirmação sem sair', async (_name, cancel) => {
    const { onLogout } = await askToLeave();

    cancel();

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onLogout).not.toHaveBeenCalled();
});

test('escolhe o aparelho clicado', async () => {
    const device = { id: '1', name: 'Sala', type: 'Split AC' };
    monta({ ok: true, devices: [device] });

    fireEvent.click(await screen.findByRole('button', { name: /^Sala/ }));

    expect(useDeviceStore.getState().selected).toEqual(device);
});

const two = {
    ok: true,
    devices: [
        { id: '1', name: 'Sala', type: 'Split AC' },
        { id: '2', name: 'Quarto', type: 'Split AC' },
    ],
};

test('mostra quais estão ligados e desligados', async () => {
    powered = { '1': true, '2': false };
    monta(two);

    expect((await screen.findByRole('img', { name: 'Ligado' })).closest('button')!.textContent).toContain('Sala');
    expect(screen.getByRole('img', { name: 'Desligado' }).closest('button')!.textContent).toContain('Quarto');
});

test('não mostra a bolinha quando não dá para ler o aparelho', async () => {
    const { readDevice } = monta(two);
    await screen.findByText('Sala');
    await vi.waitFor(() => expect(readDevice).toHaveBeenCalledTimes(2));

    expect(screen.queryByRole('img')).toBeNull();
});

test('atualiza as bolinhas quando o painel reaparece', async () => {
    powered = { '1': true };
    monta(two);
    await screen.findByRole('img', { name: 'Ligado' });

    powered = { '1': false };
    document.dispatchEvent(new Event('visibilitychange'));

    expect(await screen.findByRole('img', { name: 'Desligado' })).toBeTruthy();
});

test('ao voltar para a lista, mostra os aparelhos na hora e atualiza por trás', () => {
    useDeviceStore.setState({ devices: two.devices });

    monta(two);

    expect(screen.getByText('Sala')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
});

test('mostra as TVs da lista e escolhe a clicada', async () => {
    saved = [{ id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' }];
    monta({ ok: true, devices: [] });

    fireEvent.click(await screen.findByRole('button', { name: /^TV Quarto/ }));

    expect(useTvStore.getState().selected).toEqual(saved[0]);
});


async function askToRemove(name: string) {
    fireEvent.click(await screen.findByRole('button', { name: `Remover ${name}` }));
    return screen.getByRole('alertdialog', { name: 'Deseja remover o aparelho da lista?' });
}

test('a lixeira remove o ar depois da confirmação', async () => {
    monta(two, { ok: true, devices: [two.devices[1]!] });

    const dialog = await askToRemove('Sala');
    expect(window.ac.removeDevice).not.toHaveBeenCalled();
    expect(useDeviceStore.getState().selected).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remover' }));

    await vi.waitFor(() => expect(screen.queryByText('Sala')).toBeNull());
    expect(window.ac.removeDevice).toHaveBeenCalledWith('1');
});

test('a lixeira remove a TV depois da confirmação', async () => {
    saved = [{ id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' }];
    monta({ ok: true, devices: [] });
    window.tv.remove = vi.fn(async () => void (saved = []));

    const dialog = await askToRemove('TV Quarto');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remover' }));

    await vi.waitFor(() => expect(screen.queryByText('TV Quarto')).toBeNull());
    expect(window.tv.remove).toHaveBeenCalledWith('TV Quarto');
});

test('cancelar mantém o aparelho', async () => {
    monta(two);
    await askToRemove('Sala');

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(window.ac.removeDevice).not.toHaveBeenCalled();
    expect(screen.getByText('Sala')).toBeTruthy();
});
