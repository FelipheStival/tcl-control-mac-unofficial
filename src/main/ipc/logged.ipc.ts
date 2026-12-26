import type { IpcMain, IpcMainInvokeEvent } from 'electron';
import log from 'log';
import { LogService } from '../services/log.service';

/**
 * For requests whose failure goes back to the panel as it is: writes it down on the way.
 *
 * @param ipcMain Electron's ipcMain
 * @returns a replacement for ipcMain.handle
 */
export function loggedHandle(ipcMain: Pick<IpcMain, 'handle'>) {
    return (channel: string, handler: (event: IpcMainInvokeEvent, ...args: any[]) => unknown): void => {
        ipcMain.handle(channel, async (event, ...args) => {
            try {
                return await handler(event, ...args);
            } catch (error) {
                log.get('ipc').error(`${channel}: ${LogService.describe(error)}`);
                throw error;
            }
        });
    };
}
