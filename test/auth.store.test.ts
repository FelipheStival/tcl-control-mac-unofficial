import { beforeEach, expect, test, vi } from 'vitest';
import { useDeviceStore } from '../src/renderer/stores/device.store';
import { useAuthStore } from '../src/renderer/stores/auth.store';

beforeEach(() => {
    useAuthStore.setState(useAuthStore.getInitialState());
});

function fakeApi(hasSession: () => Promise<boolean>) {
    const ac = { login: vi.fn(), listDevices: vi.fn(), searchDevices: vi.fn(), addDevice: vi.fn(), removeDevice: vi.fn(), hasSession: vi.fn(hasSession), logout: vi.fn(async () => {}), readDevice: vi.fn(), sendDevice: vi.fn() };
    vi.stubGlobal('window', { ac });
    return ac;
}

test('começa desconectado e verificando a sessão', () => {
    expect(useAuthStore.getState().connected).toBe(false);
    expect(useAuthStore.getState().checking).toBe(true);
});

test.each([true, false])('ao abrir, usa a resposta do app sobre a sessão: %s', async (saved) => {
    fakeApi(async () => saved);

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState().connected).toBe(saved);
    expect(useAuthStore.getState().checking).toBe(false);
});

test('mostra o login se a verificação falhar', async () => {
    fakeApi(async () => Promise.reject(new Error('ipc')));

    await useAuthStore.getState().restore();

    expect(useAuthStore.getState().connected).toBe(false);
    expect(useAuthStore.getState().checking).toBe(false);
});

test('sair apaga a sessão e desconecta', async () => {
    const ac = fakeApi(async () => true);
    useAuthStore.getState().setConnected(true);

    await useAuthStore.getState().logout();

    expect(ac.logout).toHaveBeenCalled();
    expect(useAuthStore.getState().connected).toBe(false);
});

test('passa a conectado', () => {
    useAuthStore.getState().setConnected(true);

    expect(useAuthStore.getState().connected).toBe(true);
});

test('sair esquece os aparelhos da conta', async () => {
    fakeApi(async () => true);
    useDeviceStore.setState({ devices: [{ id: '1', name: 'Sala', type: 'Split AC' }], power: { '1': true } });

    await useAuthStore.getState().logout();

    expect(useDeviceStore.getState().devices).toEqual([]);
    expect(useDeviceStore.getState().power).toEqual({});
});
