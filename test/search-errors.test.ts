import emitter from 'log/lib/emitter.js';
import { expect, test, vi } from 'vitest';
import { TvService } from '../src/main/services/device/tv.service';

test('registra quando a rede não deixa enviar a busca ou o socket reclama', async () => {
    vi.useFakeTimers();
    const lines: string[] = [];
    const listener = ({ logger, messageTokens }: any) => lines.push(`${logger.level}: ${messageTokens.join(' ')}`);
    emitter.on('log', listener);
    const socket: Record<string, (error: unknown) => void> = {};
    const blocked = Object.assign(new Error('send EHOSTUNREACH'), { code: 'EHOSTUNREACH' });
    const mdns = {
        on: (event: string, fn: (error: unknown) => void) => (socket[event] = fn),
        query: (_name: string, _type: string, done: (error: unknown) => void) => done(blocked),
    };
    const finder = { server: { mdns }, find: () => ({ stop() {}, update() {} }), destroy() {} };
    const empty = { load: async () => undefined, save: async () => {} } as any;

    const search = new TvService(empty, empty, vi.fn() as any, () => finder).discoverLocalTvs();
    socket.warning!(new Error('addMembership'));
    socket.error!(new Error('EADDRINUSE'));
    await vi.runAllTimersAsync();
    await search;
    emitter.off('log', listener);
    vi.useRealTimers();

    expect(lines).toEqual([
        'error: search could not be sent: EHOSTUNREACH: send EHOSTUNREACH',
        'error: search socket: Error: addMembership',
        'error: search socket: Error: EADDRINUSE',
        'info: search: 0 found',
    ]);
});
