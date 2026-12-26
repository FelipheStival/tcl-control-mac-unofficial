import { contextBridge, ipcRenderer } from 'electron';
import { LOGIN_CHANNEL } from '../shared/constants/ipc';
import type { AcApi } from '../shared/interfaces/AcApi';

// only these functions reach the panel; ipcRenderer itself is never exposed
const api: AcApi = {
    login: (input) => ipcRenderer.invoke(LOGIN_CHANNEL, input),
};

contextBridge.exposeInMainWorld('ac', api);
