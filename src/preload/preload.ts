import { contextBridge, ipcRenderer } from 'electron';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL, TV_CONFIRM_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL, TV_OPEN_CHANNEL, TV_SAVED_CHANNEL } from '../shared/constants/ipc';
import type { AcApi } from '../shared/interfaces/AcApi';
import type { TvApi } from '../shared/interfaces/TvApi';

// only these functions reach the panel; ipcRenderer itself is never exposed
const api: AcApi = {
    login: (input) => ipcRenderer.invoke(LOGIN_CHANNEL, input),
    listDevices: (refresh) => ipcRenderer.invoke(DEVICES_CHANNEL, refresh),
    hasSession: () => ipcRenderer.invoke(SESSION_CHANNEL),
    logout: () => ipcRenderer.invoke(LOGOUT_CHANNEL),
    readDevice: (deviceId) => ipcRenderer.invoke(READ_CHANNEL, deviceId),
    sendDevice: (deviceId, changes) => ipcRenderer.invoke(SEND_CHANNEL, deviceId, changes),
};

contextBridge.exposeInMainWorld('ac', api);

const tvApi: TvApi = {
    saved: () => ipcRenderer.invoke(TV_SAVED_CHANNEL),
    discover: () => ipcRenderer.invoke(TV_DISCOVER_CHANNEL),
    open: (tv) => ipcRenderer.invoke(TV_OPEN_CHANNEL, tv),
    confirmCode: (code) => ipcRenderer.invoke(TV_CONFIRM_CHANNEL, code),
    sendKey: (key) => ipcRenderer.invoke(TV_KEY_CHANNEL, key),
};

contextBridge.exposeInMainWorld('tv', tvApi);
