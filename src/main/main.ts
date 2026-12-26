import { app, ipcMain, safeStorage, type Tray } from 'electron';
import log from 'log';
import { join } from 'node:path';
import { DEVICES_FILE, FILES_DIR, SESSION_FILE, TV_FILE, TV_LIST_FILE } from '../shared/constants/files';
import { registerIpc } from './ipc/ipc';
import { registerTvIpc } from './ipc/tv.ipc';
import { AuthService } from './services/tcl/auth.service';
import { AccountService } from './services/account.service';
import { LogService } from './services/log.service';
import { DeviceListService } from './services/device/device-list.service';
import { CloudAccessService } from './services/tcl/cloud-access.service';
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

    new LogService(app.getPath('logs')).start();
    log.info(`started, version ${app.getVersion()}`);

    const file = (name: string) => join(app.getPath('userData'), FILES_DIR, name);
    const sessions = new SessionService(file(SESSION_FILE), safeStorage);
    const devices = new AcService();
    const access = new CloudAccessService(sessions, new CloudService());
    const list = new DeviceListService(access, devices, new StorageService(file(DEVICES_FILE), safeStorage));
    const account = new AccountService(new AuthService(), sessions, access, list);
    registerIpc(ipcMain, account, list, access, devices);
    registerTvIpc(
        ipcMain,
        new TvService(new StorageService(file(TV_FILE), safeStorage), new StorageService(file(TV_LIST_FILE), safeStorage)),
    );

    tray = createTray(new PanelWindow(), app.getPath('logs'));
}

if (app.requestSingleInstanceLock()) {
    app.whenReady().then(start);
} else {
    app.quit();
}
