// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Devices } from '../src/renderer/pages/Devices';
import { useTvStore } from '../src/renderer/stores/tv.store';
import { useDeviceStore } from '../src/renderer/stores/device.store';
import type { DeviceListResult } from '../src/shared/interfaces/DeviceListResult';

beforeEach(() => {
    powered = {};
    tvs = [];
    saved = [];
    useTvStore.setState(useTvStore.getInitialState());
    useDeviceStore.setState(useDeviceStore.getInitialState());
});
afterEach(cleanup);

// which devices answer as on or off; any other one fails to be read
let powered: Record<string, boolean> = {};
let tvs: { id: string; name: string; host: string }[] = [];
let saved: typeof tvs = [];

function monta(...results: DeviceListResult[]) {
    const readDevice = vi.fn(async (id: string) =>
        id in powered ? { ok: true, state: { power: powered[id] } } : { ok: false, error: 'x' },
    );
    const listDevices = vi.fn<() => Promise<DeviceListResult>>();
    for (const result of results) listDevices.mockResolvedValueOnce(result);
    window.ac = { login: vi.fn(), listDevices, hasSession: vi.fn(), logout: vi.fn(), readDevice, sendDevice: vi.fn() };
    window.tv = { saved: vi.fn(async () => saved), discover: vi.fn(async () => tvs), open: vi.fn(), confirmCode: vi.fn(), sendKey: vi.fn() };
    const onLogout = vi.fn();
    render(<Devices onLogout={onLogout} />);
    return { listDevices, onLogout, readDevice };
}

test('mostra o nome e o tipo de cada ar-condicionado', async () => {
    monta({ ok: true, devices: [{ id: '1', name: 'Sala', type: 'Split AC' }] });

    expect(screen.getByRole('status', { name: 'Buscando aparelhos' })).toBeTruthy();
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
    const { onLogout } = monta({ ok: false, devices: [], error: 'Sessão expirada: entre de novo' });

    fireEvent.click(await screen.findByRole('button', { name: 'Entrar de novo' }));

    expect(onLogout).toHaveBeenCalled();
});

async function askToLeave() {
    const fakes = monta({ ok: true, devices: [] });
    await screen.findByText('Nenhum ar-condicionado na conta');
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

    fireEvent.click(await screen.findByRole('button', { name: /Sala/ }));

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

test('mostra as TVs encontradas na rede e escolhe a clicada', async () => {
    tvs = [{ id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' }];
    monta({ ok: true, devices: [] });

    fireEvent.click(await screen.findByRole('button', { name: /TV Quarto/ }));

    expect(useTvStore.getState().selected).toEqual(tvs[0]);
});

test('o botão de atualizar busca de novo os aparelhos e as TVs', async () => {
    const one = { ok: true, devices: [{ id: '1', name: 'Sala', type: 'Split AC' }] };
    const { listDevices } = monta(one, { ok: true, devices: [...one.devices, { id: '2', name: 'Quarto', type: 'Split AC' }] });
    await screen.findByText('Sala');
    tvs = [{ id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' }];
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Atualizar' });

    fireEvent.click(button);
    // no second search while this one is running
    expect(button.disabled).toBe(true);

    expect(await screen.findByText('Quarto')).toBeTruthy();
    expect(await screen.findByText('TV Quarto')).toBeTruthy();
    expect(listDevices).toHaveBeenLastCalledWith(true);
    await vi.waitFor(() => expect(button.disabled).toBe(false));
});

test('mostra as TVs guardadas sem esperar a busca na rede', async () => {
    saved = [{ id: 'TV Quarto', name: 'TV Quarto', host: '192.168.0.9' }];
    monta({ ok: true, devices: [] });
    window.tv.discover = vi.fn(() => new Promise<never>(() => {}));
    useTvStore.setState(useTvStore.getInitialState());
    void useTvStore.getState().discover();

    expect(await screen.findByText('TV Quarto')).toBeTruthy();
});
