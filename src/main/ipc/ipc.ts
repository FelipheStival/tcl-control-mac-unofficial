import type { IpcMain } from 'electron';
import { DEVICES_CHANNEL, READ_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL } from '../../shared/constants/ipc';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { DeviceListResult } from '../../shared/interfaces/DeviceListResult';
import type { LoginInput } from '../../shared/interfaces/LoginInput';
import type { LoginResult } from '../../shared/interfaces/LoginResult';
import type { AuthService } from '../services/tcl/auth.service';
import type { SessionService } from '../services/session.service';
import type { CloudService } from '../services/tcl/cloud.service';
import type { DeviceService } from '../services/tcl/device.service';

/**
 * Registers the requests the panel can make to the main process.
 *
 * @param ipcMain Electron's ipcMain
 * @param auth signs in to TCL
 * @param sessions stores the session
 * @param cloud gets access to the TCL cloud
 * @param devices lists the air conditioners
 */
export function registerIpc(
    ipcMain: Pick<IpcMain, 'handle'>,
    auth: Pick<AuthService, 'login'>,
    sessions: Pick<SessionService, 'save' | 'load' | 'clear'>,
    cloud: Pick<CloudService, 'connect'>,
    devices: Pick<DeviceService, 'list' | 'read'>,
): void {
    // the session never goes back to the panel, only whether it worked
    ipcMain.handle(LOGIN_CHANNEL, async (_event, input: LoginInput): Promise<LoginResult> => {
        if (!input?.email || !input?.password) {
            return { ok: false, error: 'Preencha o e-mail e a senha' };
        }
        try {
            await sessions.save(await auth.login(input));
            return { ok: true };
        } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'Erro inesperado' };
        }
    });

    ipcMain.handle(SESSION_CHANNEL, async () => (await sessions.load()) !== null);

    ipcMain.handle(LOGOUT_CHANNEL, () => sessions.clear());

    ipcMain.handle(DEVICES_CHANNEL, async (): Promise<DeviceListResult> => {
        try {
            const session = await sessions.load();
            if (!session) {
                return { ok: false, devices: [], error: 'Entre na sua conta de novo' };
            }
            return { ok: true, devices: await devices.list(await cloud.connect(session)) };
        } catch (error) {
            return { ok: false, devices: [], error: error instanceof Error ? error.message : 'Erro inesperado' };
        }
    });

    ipcMain.handle(READ_CHANNEL, async (_event, deviceId: string): Promise<AcStateResult> => {
        try {
            const session = await sessions.load();
            if (!session) {
                return { ok: false, error: 'Entre na sua conta de novo' };
            }
            return { ok: true, state: await devices.read(await cloud.connect(session), deviceId) };
        } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'Erro inesperado' };
        }
    });
}
