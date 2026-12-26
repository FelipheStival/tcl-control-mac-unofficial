import { contextBridge, ipcRenderer } from 'electron';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL } from '../shared/constants/ipc';
import type { AcApi } from '../shared/interfaces/AcApi';

// only these functions reach the panel; ipcRenderer itself is never exposed
const api: AcApi = {
    login: (input) => ipcRenderer.invoke(LOGIN_CHANNEL, input),
    listDevices: () => ipcRenderer.invoke(DEVICES_CHANNEL),
    hasSession: () => ipcRenderer.invoke(SESSION_CHANNEL),
    logout: () => ipcRenderer.invoke(LOGOUT_CHANNEL),
    readDevice: (deviceId) => ipcRenderer.invoke(READ_CHANNEL, deviceId),
    sendDevice: (deviceId, changes) => ipcRenderer.invoke(SEND_CHANNEL, deviceId, changes),
};

contextBridge.exposeInMainWorld('ac', api);
