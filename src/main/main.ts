import { app, ipcMain, safeStorage, type Tray } from 'electron';
import { join } from 'node:path';
import { FILES_DIR, SESSION_FILE } from '../shared/constants/files';
import { registerIpc } from './ipc/ipc';
import { AuthService } from './services/tcl/auth.service';
import { SessionService } from './services/session.service';
import { CloudService } from './services/tcl/cloud.service';
import { DeviceService } from './services/tcl/device.service';
import { createTray } from './tray/tray';
import { PanelWindow } from './window/window';

// kept at module level so the icon is not garbage collected
let tray: Tray | undefined;

function start(): void {
    app.dock?.hide();

    const sessions = new SessionService(join(app.getPath('userData'), FILES_DIR, SESSION_FILE), safeStorage);
    registerIpc(ipcMain, new AuthService(), sessions, new CloudService(), new DeviceService());

    tray = createTray(new PanelWindow());
}

if (app.requestSingleInstanceLock()) {
    app.whenReady().then(start);
} else {
    app.quit();
}
