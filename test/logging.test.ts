import type { IpcMain } from 'electron';
import emitter from 'log/lib/emitter.js';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { registerIpc } from '../src/main/ipc/ipc';
import { registerTvIpc } from '../src/main/ipc/tv.ipc';
import { TvService } from '../src/main/services/device/tv.service';
import { DEVICES_SEARCH_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL } from '../src/shared/constants/ipc';
import { TvKey } from '../src/shared/enums/TvKey';

let lines: string[];
const listener = ({ logger, messageTokens }: any) =>
    lines.push(`${logger.level} ${logger.namespace}: ${messageTokens.join(' ')}`);
beforeEach(() => {
    lines = [];
    emitter.on('log', listener);
});
afterEach(() => {
    emitter.off('log', listener);
    vi.useRealTimers();
});

function ipc() {
    const handlers = new Map<string, (...args: unknown[]) => unknown>();
    const main = { handle: (channel: string, fn: any) => void handlers.set(channel, fn) } as Pick<IpcMain, 'handle'>;
    const ask = (channel: string, arg?: unknown) => handlers.get(channel)!({}, arg);
    return { main, ask };
}
const fail = (message: string) => async () => {
    throw new Error(message);
};

test('registra o erro de um pedido da conta ou do ar', async () => {
    const { main, ask } = ipc();
    registerIpc(main, {} as any, { search: fail('Sem conexão') } as any, {} as any, {} as any);
    await ask(DEVICES_SEARCH_CHANNEL);

    expect(lines).toEqual(['error ipc: Sem conexão']);
});

test('registra o erro da TV, inclusive o da busca', async () => {
    const { main, ask } = ipc();
    registerTvIpc(main, { discoverLocalTvs: fail('EHOSTUNREACH'), sendKey: fail('Conecte-se à TV primeiro') } as any);
    await ask(TV_DISCOVER_CHANNEL);
    await ask(TV_KEY_CHANNEL, TvKey.Home);

    expect(lines).toEqual(['error tv: search failed: EHOSTUNREACH', 'error tv: Conecte-se à TV primeiro']);
});

test('registra quantas TVs a busca achou', async () => {
    vi.useFakeTimers();
    const finder = { find: () => ({ stop() {}, update() {} }), destroy() {} };
    const empty = { load: async () => undefined, save: async () => {} } as any;
    const search = new TvService(empty, empty, vi.fn() as any, () => finder).discoverLocalTvs();
    await vi.runAllTimersAsync();
    await search;

    expect(lines).toEqual(['info tv: search: 0 found']);
});
