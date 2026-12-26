import type { IpcMain } from 'electron';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL, DEVICES_ADD_CHANNEL, DEVICES_SEARCH_CHANNEL, DEVICES_REMOVE_CHANNEL } from '../../shared/constants/ipc';
import { NOT_SIGNED_IN, SESSION_EXPIRED } from '../../shared/constants/errors';
import type { AcChanges } from '../../shared/interfaces/AcChanges';
import type { AcState } from '../../shared/interfaces/AcState';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { Device } from '../../shared/interfaces/Device';
import type { CloudSession } from '../../shared/interfaces/CloudSession';
import type { DeviceListResult } from '../../shared/interfaces/DeviceListResult';
import type { LoginInput } from '../../shared/interfaces/LoginInput';
import type { LoginResult } from '../../shared/interfaces/LoginResult';
import type { AuthService } from '../services/tcl/auth.service';
import type { SessionService } from '../services/session.service';
import type { StorageService } from '../services/storage.service';
import type { CloudService } from '../services/tcl/cloud.service';
import type { AcService } from '../services/device/ac.service';

/**
 * Registers the requests the panel can make to the main process.
 *
 * @param ipcMain Electron's ipcMain
 * @param auth signs in to TCL
 * @param sessions stores the session
 * @param cloud gets access to the TCL cloud
 * @param devices lists the air conditioners
 * @param saved keeps the air conditioners the user added
 */
export function registerIpc(
    ipcMain: Pick<IpcMain, 'handle'>,
    auth: Pick<AuthService, 'login'>,
    sessions: Pick<SessionService, 'save' | 'load' | 'clear'>,
    cloud: Pick<CloudService, 'connect'>,
    devices: Pick<AcService, 'list' | 'read' | 'send'>,
    saved: Pick<StorageService<Device[]>, 'load' | 'save' | 'clear'>,
): void {
    // the cloud access is kept in memory, so each click does not sign in again
    let access: CloudSession | undefined;

    async function withCloud<T>(action: (access: CloudSession) => Promise<T>): Promise<T> {
        if (access) {
            try {
                return await action(access);
            } catch {
                // it may have expired: get a new one and try once more
                access = undefined;
            }
        }
        const session = await sessions.load();
        if (!session) {
            throw new Error(NOT_SIGNED_IN);
        }
        access = await cloud.connect(session);
        return action(access);
    }

    function failure(error: unknown) {
        const message = error instanceof Error ? error.message : 'Algo deu errado. Tente de novo';
        const expired = message === SESSION_EXPIRED || message === NOT_SIGNED_IN;
        return { ok: false, error: message, ...(expired && { expired }) };
    }

    async function stateResult(action: (access: CloudSession) => Promise<AcState>): Promise<AcStateResult> {
        try {
            return { ok: true, state: await withCloud(action) };
        } catch (error) {
            return failure(error);
        }
    }

    // the session never goes back to the panel, only whether it worked
    ipcMain.handle(LOGIN_CHANNEL, async (_event, input: LoginInput): Promise<LoginResult> => {
        if (!input?.email || !input?.password) {
            return { ok: false, error: 'Preencha o e-mail e a senha' };
        }
        access = undefined;
        try {
            const session = await auth.login(input);
            // the list belongs to an account: signing in again to the same one keeps it
            if ((await sessions.load())?.user !== session.user) {
                await saved.clear();
            }
            await sessions.save(session);
            return { ok: true };
        } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'Algo deu errado. Tente de novo' };
        }
    });

    ipcMain.handle(SESSION_CHANNEL, async () => (await sessions.load()) !== null);

    ipcMain.handle(LOGOUT_CHANNEL, async () => {
        access = undefined;
        await saved.clear();
        return sessions.clear();
    });

    const added = async () => (await saved.load()) ?? [];

    ipcMain.handle(DEVICES_CHANNEL, async (): Promise<DeviceListResult> => ({ ok: true, devices: await added() }));

    ipcMain.handle(DEVICES_SEARCH_CHANNEL, async (): Promise<DeviceListResult> => {
        try {
            const found = await withCloud((access) => devices.list(access));
            const known = new Set((await added()).map((device) => device.id));
            return { ok: true, devices: found.filter((device) => !known.has(device.id)) };
        } catch (error) {
            return { ...failure(error), devices: [] };
        }
    });

    ipcMain.handle(DEVICES_ADD_CHANNEL, async (_event, device: Device) => {
        const others = (await added()).filter(({ id }) => id !== device.id);
        await saved.save([...others, device]);
    });

    ipcMain.handle(DEVICES_REMOVE_CHANNEL, async (_event, deviceId: string) => {
        await saved.save((await added()).filter(({ id }) => id !== deviceId));
    });

    ipcMain.handle(READ_CHANNEL, (_event, deviceId: string) =>
        stateResult((access) => devices.read(access, deviceId)),
    );

    ipcMain.handle(SEND_CHANNEL, (_event, deviceId: string, changes: AcChanges) =>
        stateResult((access) => devices.send(access, deviceId, changes)),
    );
}
