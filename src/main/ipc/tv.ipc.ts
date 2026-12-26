import type { IpcMain } from 'electron';
import { TV_CONFIRM_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL, TV_OPEN_CHANNEL, TV_SAVED_CHANNEL, TV_ADD_CHANNEL, TV_REMOVE_CHANNEL } from '../../shared/constants/ipc';
import type { Tv } from '../../shared/interfaces/Tv';
import type { TvKey } from '../../shared/interfaces/TvKey';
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
    tvs: Pick<TvService, 'savedTvs' | 'addTv' | 'removeTv' | 'discoverLocalTvs' | 'isPaired' | 'pair' | 'confirmCode' | 'connect' | 'sendKey'>,
): void {
    async function result(action: () => unknown, extra?: Partial<TvResult>): Promise<TvResult> {
        try {
            await action();
            return { ok: true, ...extra };
        } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'Algo deu errado. Tente de novo' };
        }
    }

    ipcMain.handle(TV_SAVED_CHANNEL, () => tvs.savedTvs());

    ipcMain.handle(TV_DISCOVER_CHANNEL, () => tvs.discoverLocalTvs().catch(() => []));

    ipcMain.handle(TV_ADD_CHANNEL, (_event, tv: Tv) => tvs.addTv(tv));

    ipcMain.handle(TV_REMOVE_CHANNEL, (_event, tvId: string) => tvs.removeTv(tvId));

    ipcMain.handle(TV_OPEN_CHANNEL, async (_event, tv: Tv) =>
        (await tvs.isPaired(tv))
            ? result(() => tvs.connect(tv))
            : result(() => tvs.pair(tv), { needsCode: true }),
    );

    ipcMain.handle(TV_CONFIRM_CHANNEL, (_event, code: string) => result(() => tvs.confirmCode(code)));

    ipcMain.handle(TV_KEY_CHANNEL, (_event, key: TvKey) => result(() => tvs.sendKey(key)));
}
