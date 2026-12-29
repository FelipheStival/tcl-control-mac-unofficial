import { TvApp } from '../src/shared/enums/TvApp';
import { TvKey } from '../src/shared/enums/TvKey';
import { expect, test, vi } from 'vitest';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL, DEVICES_ADD_CHANNEL, DEVICES_SEARCH_CHANNEL, TV_ADD_CHANNEL, DEVICES_REMOVE_CHANNEL, TV_REMOVE_CHANNEL, TV_CONFIRM_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL, TV_OPEN_CHANNEL, TV_SAVED_CHANNEL, TV_APP_CHANNEL, TV_POWER_CHANNEL, TV_TEXT_CHANNEL } from '../src/shared/constants/ipc';

const electron = vi.hoisted(() => ({
    contextBridge: { exposeInMainWorld: vi.fn() },
    ipcRenderer: { invoke: vi.fn(async () => ({ ok: true })) },
}));
vi.mock('electron', () => electron);

test('expõe só os pedidos conhecidos em window.ac e os encaminha ao processo principal', async () => {
    await import('../src/preload/preload');

    const [name, api] = electron.contextBridge.exposeInMainWorld.mock.calls[0]!;
    expect(name).toBe('ac');
    expect(Object.keys(api)).toEqual(['login', 'listDevices', 'searchDevices', 'addDevice', 'removeDevice', 'hasSession', 'logout', 'readDevice', 'sendDevice']);

    const input = { email: 'pessoa@exemplo.com', password: 'abc' };
    await expect(api.login(input)).resolves.toEqual({ ok: true });
    expect(electron.ipcRenderer.invoke).toHaveBeenCalledWith(LOGIN_CHANNEL, input);

    await api.listDevices();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(DEVICES_CHANNEL);
    await api.removeDevice('1');
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(DEVICES_REMOVE_CHANNEL, '1');
    await api.searchDevices();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(DEVICES_SEARCH_CHANNEL);
    await api.addDevice({ id: '1', name: 'Sala', type: 'Split AC' });
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(DEVICES_ADD_CHANNEL, { id: '1', name: 'Sala', type: 'Split AC' });

    await api.hasSession();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(SESSION_CHANNEL);

    await api.logout();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(LOGOUT_CHANNEL);

    await api.readDevice('DEV1');
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(READ_CHANNEL, 'DEV1');

    await api.sendDevice('DEV1', { power: true });
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(SEND_CHANNEL, 'DEV1', { power: true });
});

test('expõe os pedidos da TV em window.tv', async () => {
    // run the preload again: the calls made by the first import were cleared
    vi.resetModules();
    await import('../src/preload/preload');

    const [, api] = electron.contextBridge.exposeInMainWorld.mock.calls.find(([name]) => name === 'tv')!;
    const tv = { id: 'a', name: 'a', host: '1.2.3.4' };

    await api.saved();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_SAVED_CHANNEL);
    await api.add(tv);
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_ADD_CHANNEL, tv);
    await api.remove('a');
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_REMOVE_CHANNEL, 'a');
    await api.discover();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_DISCOVER_CHANNEL);
    await api.open(tv);
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_OPEN_CHANNEL, tv);
    await api.confirmCode('A1B2C3');
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_CONFIRM_CHANNEL, 'A1B2C3');
    await api.sendKey(TvKey.Mute);
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_KEY_CHANNEL, TvKey.Mute);
    await api.openApp(TvApp.YouTube);
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_APP_CHANNEL, TvApp.YouTube);
    await api.sendText('dark');
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_TEXT_CHANNEL, 'dark');
    await api.powered();
    expect(electron.ipcRenderer.invoke).toHaveBeenLastCalledWith(TV_POWER_CHANNEL);
});
