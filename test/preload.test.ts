import { expect, test, vi } from 'vitest';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL } from '../src/shared/constants/ipc';

const electron = vi.hoisted(() => ({
    contextBridge: { exposeInMainWorld: vi.fn() },
    ipcRenderer: { invoke: vi.fn(async () => ({ ok: true })) },
}));
vi.mock('electron', () => electron);

test('expõe só os pedidos conhecidos em window.ac e os encaminha ao processo principal', async () => {
    await import('../src/preload/preload');

    const [name, api] = electron.contextBridge.exposeInMainWorld.mock.calls[0]!;
    expect(name).toBe('ac');
    expect(Object.keys(api)).toEqual(['login', 'listDevices', 'hasSession', 'logout', 'readDevice', 'sendDevice']);

    const input = { email: 'pessoa@exemplo.com', password: 'abc' };
    await expect(api.login(input)).resolves.toEqual({ ok: true });
    expect(electron.ipcRenderer.invoke).toHaveBeenCalledWith(LOGIN_CHANNEL, input);

    await api.listDevices();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(DEVICES_CHANNEL);

    await api.hasSession();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(SESSION_CHANNEL);

    await api.logout();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(LOGOUT_CHANNEL);

    await api.readDevice('DEV1');
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(READ_CHANNEL, 'DEV1');

    await api.sendDevice('DEV1', { power: true });
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(SEND_CHANNEL, 'DEV1', { power: true });
});
