import { app, ipcMain, safeStorage, type Tray } from 'electron';
import { join } from 'node:path';
import { DEVICES_FILE, FILES_DIR, SESSION_FILE, TV_FILE, TV_LIST_FILE } from '../shared/constants/files';
import { registerIpc } from './ipc/ipc';
import { registerTvIpc } from './ipc/tv.ipc';
import { AuthService } from './services/tcl/auth.service';
import { SessionService } from './services/session.service';
import { CloudService } from './services/tcl/cloud.service';
import { AcService } from './services/device/ac.service';
import { TvService } from './services/device/tv.service';
import { StorageService } from './services/storage.service';
import { createTray } from './tray/tray';
import { PanelWindow } from './window/window';

// kept at module level so the icon is not garbage collected
let tray: Tray | undefined;

function start(): void {
    app.dock?.hide();

    const file = (name: string) => join(app.getPath('userData'), FILES_DIR, name);
    const sessions = new SessionService(file(SESSION_FILE), safeStorage);
    registerIpc(
        ipcMain,
        new AuthService(),
        sessions,
        new CloudService(),
        new AcService(),
        new StorageService(file(DEVICES_FILE), safeStorage),
    );
    registerTvIpc(
        ipcMain,
        new TvService(new StorageService(file(TV_FILE), safeStorage), new StorageService(file(TV_LIST_FILE), safeStorage)),
    );

    tray = createTray(new PanelWindow());
}

if (app.requestSingleInstanceLock()) {
    app.whenReady().then(start);
} else {
    app.quit();
}
