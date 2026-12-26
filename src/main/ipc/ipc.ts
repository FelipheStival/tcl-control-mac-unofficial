import type { IpcMain } from 'electron';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL } from '../../shared/constants/ipc';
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
 * @param saved keeps the last list of air conditioners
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
            throw new Error('Entre na sua conta de novo');
        }
        access = await cloud.connect(session);
        return action(access);
    }

    async function stateResult(action: (access: CloudSession) => Promise<AcState>): Promise<AcStateResult> {
        try {
            return { ok: true, state: await withCloud(action) };
        } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'Algo deu errado. Tente de novo' };
        }
    }

    // the session never goes back to the panel, only whether it worked
    ipcMain.handle(LOGIN_CHANNEL, async (_event, input: LoginInput): Promise<LoginResult> => {
        if (!input?.email || !input?.password) {
            return { ok: false, error: 'Preencha o e-mail e a senha' };
        }
        access = undefined;
        try {
            // it may be another account
            await saved.clear();
            await sessions.save(await auth.login(input));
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

    ipcMain.handle(DEVICES_CHANNEL, async (_event, refresh?: boolean): Promise<DeviceListResult> => {
        try {
            const known = refresh ? null : await saved.load();
            if (known?.length) {
                return { ok: true, devices: known };
            }
            const found = await withCloud((access) => devices.list(access));
            // not being able to save must not hide the list
            await saved.save(found).catch(() => {});
            return { ok: true, devices: found };
        } catch (error) {
            return { ok: false, devices: [], error: error instanceof Error ? error.message : 'Algo deu errado. Tente de novo' };
        }
    });

    ipcMain.handle(READ_CHANNEL, (_event, deviceId: string) =>
        stateResult((access) => devices.read(access, deviceId)),
    );

    ipcMain.handle(SEND_CHANNEL, (_event, deviceId: string, changes: AcChanges) =>
        stateResult((access) => devices.send(access, deviceId, changes)),
    );
}
