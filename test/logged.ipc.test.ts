import type { IpcMain } from 'electron';
import emitter from 'log/lib/emitter.js';
import { expect, test } from 'vitest';
import { registerIpc } from '../src/main/ipc/ipc';
import { registerTvIpc } from '../src/main/ipc/tv.ipc';
import * as channels from '../src/shared/constants/ipc';

test('registra a falha também nos pedidos sem resposta de erro, sem escondê-la do painel', async () => {
    const lines: string[] = [];
    const listener = ({ messageTokens }: any) => lines.push(messageTokens.join(' '));
    emitter.on('log', listener);
    const handlers = new Map<string, (...args: unknown[]) => unknown>();
    const ipcMain = { handle: (channel: string, fn: any) => void handlers.set(channel, fn) } as Pick<IpcMain, 'handle'>;
    const fail = async () => {
        throw new Error('disco cheio');
    };
    registerIpc(ipcMain, { signOut: fail, isSignedIn: fail } as any, { added: fail, add: fail, remove: fail } as any, {} as any, {} as any);
    registerTvIpc(ipcMain, { savedTvs: fail, addTv: fail, removeTv: fail } as any);

    const silent = [
        channels.LOGOUT_CHANNEL,
        channels.SESSION_CHANNEL,
        channels.DEVICES_CHANNEL,
        channels.DEVICES_ADD_CHANNEL,
        channels.DEVICES_REMOVE_CHANNEL,
        channels.TV_SAVED_CHANNEL,
        channels.TV_ADD_CHANNEL,
        channels.TV_REMOVE_CHANNEL,
    ];
    for (const channel of silent) {
        await expect(handlers.get(channel)!({}, {})).rejects.toThrow('disco cheio');
    }
    emitter.off('log', listener);

    expect(lines).toEqual(silent.map((channel) => `${channel}: Error: disco cheio`));
});
