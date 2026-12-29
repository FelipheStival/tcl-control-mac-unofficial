import { contextBridge, ipcRenderer } from 'electron';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL, DEVICES_ADD_CHANNEL, DEVICES_SEARCH_CHANNEL, TV_ADD_CHANNEL, DEVICES_REMOVE_CHANNEL, TV_REMOVE_CHANNEL, TV_CONFIRM_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL, TV_OPEN_CHANNEL, TV_SAVED_CHANNEL, TV_APP_CHANNEL, TV_POWER_CHANNEL, TV_TEXT_CHANNEL } from '../shared/constants/ipc';
import type { AcApi } from '../shared/interfaces/AcApi';
import type { TvApi } from '../shared/interfaces/TvApi';

// only these functions reach the panel; ipcRenderer itself is never exposed
const api: AcApi = {
    login: (input) => ipcRenderer.invoke(LOGIN_CHANNEL, input),
    listDevices: () => ipcRenderer.invoke(DEVICES_CHANNEL),
    searchDevices: () => ipcRenderer.invoke(DEVICES_SEARCH_CHANNEL),
    addDevice: (device) => ipcRenderer.invoke(DEVICES_ADD_CHANNEL, device),
    removeDevice: (deviceId) => ipcRenderer.invoke(DEVICES_REMOVE_CHANNEL, deviceId),
    hasSession: () => ipcRenderer.invoke(SESSION_CHANNEL),
    logout: () => ipcRenderer.invoke(LOGOUT_CHANNEL),
    readDevice: (deviceId) => ipcRenderer.invoke(READ_CHANNEL, deviceId),
    sendDevice: (deviceId, changes) => ipcRenderer.invoke(SEND_CHANNEL, deviceId, changes),
};

contextBridge.exposeInMainWorld('ac', api);

const tvApi: TvApi = {
    saved: () => ipcRenderer.invoke(TV_SAVED_CHANNEL),
    discover: () => ipcRenderer.invoke(TV_DISCOVER_CHANNEL),
    add: (tv) => ipcRenderer.invoke(TV_ADD_CHANNEL, tv),
    remove: (tvId) => ipcRenderer.invoke(TV_REMOVE_CHANNEL, tvId),
    open: (tv) => ipcRenderer.invoke(TV_OPEN_CHANNEL, tv),
    confirmCode: (code) => ipcRenderer.invoke(TV_CONFIRM_CHANNEL, code),
    sendKey: (key) => ipcRenderer.invoke(TV_KEY_CHANNEL, key),
    openApp: (app) => ipcRenderer.invoke(TV_APP_CHANNEL, app),
    sendText: (text) => ipcRenderer.invoke(TV_TEXT_CHANNEL, text),
    powered: () => ipcRenderer.invoke(TV_POWER_CHANNEL),
};

contextBridge.exposeInMainWorld('tv', tvApi);
