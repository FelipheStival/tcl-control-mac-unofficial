import { expect, test, vi } from 'vitest';
import { DEVICES_CHANNEL, LOGIN_CHANNEL } from '../src/shared/constants/ipc';

const electron = vi.hoisted(() => ({
    contextBridge: { exposeInMainWorld: vi.fn() },
    ipcRenderer: { invoke: vi.fn(async () => ({ ok: true })) },
}));
vi.mock('electron', () => electron);

test('expõe só o login e a lista em window.ac e os encaminha ao processo principal', async () => {
    await import('../src/preload/preload');

    const [name, api] = electron.contextBridge.exposeInMainWorld.mock.calls[0]!;
    expect(name).toBe('ac');
    expect(Object.keys(api)).toEqual(['login', 'listDevices']);

    const input = { email: 'pessoa@exemplo.com', password: 'abc' };
    await expect(api.login(input)).resolves.toEqual({ ok: true });
    expect(electron.ipcRenderer.invoke).toHaveBeenCalledWith(LOGIN_CHANNEL, input);

    await api.listDevices();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(DEVICES_CHANNEL);
});
