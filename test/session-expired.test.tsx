// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SessionExpired } from '../src/renderer/components/SessionExpired';
import { AddDevice } from '../src/renderer/pages/AddDevice';
import { Control } from '../src/renderer/pages/Control';
import { useAuthStore } from '../src/renderer/stores/auth.store';
import { useDeviceStore } from '../src/renderer/stores/device.store';

const device = { id: '1', name: 'Sala', type: 'Split AC' };
const expired = { ok: false, expired: true, error: 'Sua sessão expirou. Entre de novo' };
const logout = vi.fn();

beforeEach(() => {
    window.ac = {
        login: vi.fn(),
        listDevices: vi.fn(),
        searchDevices: vi.fn(async () => ({ ...expired, devices: [] })),
        addDevice: vi.fn(),
        removeDevice: vi.fn(),
        hasSession: vi.fn(),
        logout,
        readDevice: vi.fn(async () => expired),
        sendDevice: vi.fn(),
    };
    window.tv = { saved: vi.fn(), add: vi.fn(), remove: vi.fn(), discover: vi.fn(async () => []), open: vi.fn(), confirmCode: vi.fn(), sendKey: vi.fn(), openApp: vi.fn(), sendText: vi.fn(), powered: vi.fn() };
    useAuthStore.setState({ connected: true });
    useDeviceStore.setState({ selected: device, devices: [device] });
});
afterEach(cleanup);

test('volta para o login sem apagar a lista de aparelhos', () => {
    render(<SessionExpired />);
    expect(screen.getByRole('alert').textContent).toBe('Sua sessão expirou');

    fireEvent.click(screen.getByRole('button', { name: 'Entrar de novo' }));

    expect(useAuthStore.getState().connected).toBe(false);
    expect(useDeviceStore.getState().selected).toBeNull();
    expect(useDeviceStore.getState().devices).toEqual([device]);
    expect(logout).not.toHaveBeenCalled();
});

test.each([
    ['a tela do ar', <Control device={device} onBack={() => {}} />],
    ['a tela de adicionar', <AddDevice onBack={() => {}} />],
])('%s mostra o aviso quando a sessão vence', async (_name, screenUnderTest) => {
    render(screenUnderTest);

    expect(await screen.findByRole('button', { name: 'Entrar de novo' })).toBeTruthy();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    expect(screen.queryByText('Nenhum aparelho novo encontrado')).toBeNull();
});
