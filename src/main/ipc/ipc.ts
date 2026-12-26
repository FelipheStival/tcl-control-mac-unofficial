import type { IpcMain } from 'electron';
import log from 'log';
import { loggedHandle } from './logged.ipc';
import { NOT_SIGNED_IN, SESSION_EXPIRED } from '../../shared/constants/errors';
import {
    DEVICES_ADD_CHANNEL,
    DEVICES_CHANNEL,
    DEVICES_REMOVE_CHANNEL,
    DEVICES_SEARCH_CHANNEL,
    LOGIN_CHANNEL,
    LOGOUT_CHANNEL,
    READ_CHANNEL,
    SEND_CHANNEL,
    SESSION_CHANNEL,
} from '../../shared/constants/ipc';
import type { AcChanges } from '../../shared/interfaces/AcChanges';
import type { AcState } from '../../shared/interfaces/AcState';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { CloudSession } from '../../shared/interfaces/CloudSession';
import type { Device } from '../../shared/interfaces/Device';
import type { DeviceListResult } from '../../shared/interfaces/DeviceListResult';
import type { LoginInput } from '../../shared/interfaces/LoginInput';
import type { LoginResult } from '../../shared/interfaces/LoginResult';
import type { AccountService } from '../services/account.service';
import type { AcService } from '../services/device/ac.service';
import type { DeviceListService } from '../services/device/device-list.service';
import type { CloudAccessService } from '../services/tcl/cloud-access.service';

/** Turns an error into the answer the panel understands. */
function failure(error: unknown) {
    const message = error instanceof Error ? error.message : 'Algo deu errado. Tente de novo';
    log.get('ipc').error(message);
    const expired = message === SESSION_EXPIRED || message === NOT_SIGNED_IN;
    return { ok: false, error: message, ...(expired && { expired }) };
}

/**
 * Registers the requests the panel can make about the account and the air conditioners.
 * It only receives each request and hands it to a service.
 *
 * @param ipcMain Electron's ipcMain
 * @param account signs in and out
 * @param list the air conditioners in the list
 * @param access runs requests in the TCL cloud
 * @param devices reads and controls an air conditioner
 */
export function registerIpc(
    ipcMain: Pick<IpcMain, 'handle'>,
    account: Pick<AccountService, 'signIn' | 'signOut' | 'isSignedIn'>,
    list: Pick<DeviceListService, 'added' | 'search' | 'add' | 'remove'>,
    access: Pick<CloudAccessService, 'run'>,
    devices: Pick<AcService, 'read' | 'send'>,
): void {
    async function stateResult(action: (cloud: CloudSession) => Promise<AcState>): Promise<AcStateResult> {
        try {
            return { ok: true, state: await access.run(action) };
        } catch (error) {
            return failure(error);
        }
    }

    const handle = loggedHandle(ipcMain);

    // the session never goes back to the panel, only whether it worked
    ipcMain.handle(LOGIN_CHANNEL, async (_event, input: LoginInput): Promise<LoginResult> => {
        try {
            await account.signIn(input);
            return { ok: true };
        } catch (error) {
            return failure(error);
        }
    });
    handle(LOGOUT_CHANNEL, () => account.signOut());
    handle(SESSION_CHANNEL, () => account.isSignedIn());

    handle(DEVICES_CHANNEL, async (): Promise<DeviceListResult> => ({ ok: true, devices: await list.added() }));
    ipcMain.handle(DEVICES_SEARCH_CHANNEL, async (): Promise<DeviceListResult> => {
        try {
            return { ok: true, devices: await list.search() };
        } catch (error) {
            return { ...failure(error), devices: [] };
        }
    });
    handle(DEVICES_ADD_CHANNEL, (_event, device: Device) => list.add(device));
    handle(DEVICES_REMOVE_CHANNEL, (_event, deviceId: string) => list.remove(deviceId));

    ipcMain.handle(READ_CHANNEL, (_event, deviceId: string) =>
        stateResult((cloud) => devices.read(cloud, deviceId)),
    );
    ipcMain.handle(SEND_CHANNEL, (_event, deviceId: string, changes: AcChanges) =>
        stateResult((cloud) => devices.send(cloud, deviceId, changes)),
    );
}
