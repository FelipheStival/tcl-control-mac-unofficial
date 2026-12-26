import type { IpcMain } from 'electron';
import { LOGIN_CHANNEL } from '../../shared/constants/ipc';
import type { LoginInput } from '../../shared/interfaces/LoginInput';
import type { LoginResult } from '../../shared/interfaces/LoginResult';
import type { AuthService } from '../services/tcl/auth.service';
import type { SessionService } from '../services/session.service';

/**
 * Registers the requests the panel can make to the main process.
 *
 * @param ipcMain Electron's ipcMain
 * @param auth signs in to TCL
 * @param sessions stores the session
 */
export function registerIpc(
    ipcMain: Pick<IpcMain, 'handle'>,
    auth: Pick<AuthService, 'login'>,
    sessions: Pick<SessionService, 'save'>,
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
}
