import type { IpcMain } from 'electron';
import log from 'log';
import { loggedHandle } from './logged.ipc';
import { TV_CONFIRM_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL, TV_OPEN_CHANNEL, TV_SAVED_CHANNEL, TV_ADD_CHANNEL, TV_REMOVE_CHANNEL, TV_APP_CHANNEL, TV_POWER_CHANNEL, TV_TEXT_CHANNEL } from '../../shared/constants/ipc';
import type { Tv } from '../../shared/interfaces/Tv';
import type { TvApp } from '../../shared/enums/TvApp';
import type { TvKey } from '../../shared/enums/TvKey';
import type { TvResult } from '../../shared/interfaces/TvResult';
import type { TvService } from '../services/device/tv.service';

/**
 * Registers the requests the panel can make about TVs.
 *
 * @param ipcMain Electron's ipcMain
 * @param tvs finds, pairs and controls the TVs
 */
export function registerTvIpc(
    ipcMain: Pick<IpcMain, 'handle'>,
    tvs: Pick<TvService, 'savedTvs' | 'addTv' | 'removeTv' | 'discoverLocalTvs' | 'open' | 'confirmCode' | 'sendKey' | 'openApp' | 'isOn' | 'sendText'>,
): void {
    async function result(action: () => unknown): Promise<TvResult> {
        try {
            await action();
            return { ok: true };
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Algo deu errado. Tente de novo';
            log.get('tv').error(message);
            return { ok: false, error: message };
        }
    }

    const handle = loggedHandle(ipcMain);

    handle(TV_SAVED_CHANNEL, () => tvs.savedTvs());

    ipcMain.handle(TV_DISCOVER_CHANNEL, () => tvs.discoverLocalTvs().catch((error: unknown) => {
        log.get('tv').error(`search failed: ${error instanceof Error ? error.message : error}`);
        return [];
    }));

    handle(TV_ADD_CHANNEL, (_event, tv: Tv) => tvs.addTv(tv));

    handle(TV_REMOVE_CHANNEL, (_event, tvId: string) => tvs.removeTv(tvId));

    ipcMain.handle(TV_OPEN_CHANNEL, async (_event, tv: Tv): Promise<TvResult> => {
        let needsCode = false;
        const answer = await result(async () => (needsCode = await tvs.open(tv)));
        return needsCode ? { ...answer, needsCode } : answer;
    });

    ipcMain.handle(TV_CONFIRM_CHANNEL, (_event, code: string) => result(() => tvs.confirmCode(code)));

    ipcMain.handle(TV_KEY_CHANNEL, (_event, key: TvKey) => result(() => tvs.sendKey(key)));

    ipcMain.handle(TV_APP_CHANNEL, (_event, app: TvApp) => result(() => tvs.openApp(app)));

    ipcMain.handle(TV_TEXT_CHANNEL, (_event, text: string) => result(() => tvs.sendText(text)));

    handle(TV_POWER_CHANNEL, async () => tvs.isOn());
}
