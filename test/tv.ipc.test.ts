import type { IpcMain } from 'electron';
import { expect, test, vi } from 'vitest';
import { registerTvIpc } from '../src/main/ipc/tv.ipc';
import { TV_CONFIRM_CHANNEL, TV_DISCOVER_CHANNEL, TV_KEY_CHANNEL, TV_OPEN_CHANNEL, TV_SAVED_CHANNEL, TV_ADD_CHANNEL, TV_REMOVE_CHANNEL } from '../src/shared/constants/ipc';

const tv = { id: 'Sala TV', name: 'Sala TV', host: '192.168.0.20' };

function monta(paired: boolean) {
    const handlers = new Map<string, (...args: unknown[]) => unknown>();
    const ipcMain = { handle: (channel: string, fn: any) => void handlers.set(channel, fn) } as Pick<IpcMain, 'handle'>;
    const tvs = {
        discoverLocalTvs: vi.fn(async () => [tv]),
        savedTvs: vi.fn(async () => [tv]),
        addTv: vi.fn(async () => {}),
        removeTv: vi.fn(async () => {}),
        isPaired: vi.fn(async () => paired),
        pair: vi.fn(async () => {}),
        confirmCode: vi.fn(async () => {}),
        connect: vi.fn(async () => {}),
        sendKey: vi.fn(),
    };
    registerTvIpc(ipcMain, tvs);
    const ask = (channel: string, arg?: unknown) => handlers.get(channel)!({}, arg);
    return { tvs, ask };
}

test('entrega as TVs encontradas, ou nenhuma se a busca falhar', async () => {
    const { tvs, ask } = monta(true);
    await expect(ask(TV_DISCOVER_CHANNEL)).resolves.toEqual([tv]);

    tvs.discoverLocalTvs.mockRejectedValueOnce(new Error('sem rede'));
    await expect(ask(TV_DISCOVER_CHANNEL)).resolves.toEqual([]);
    await expect(ask(TV_SAVED_CHANNEL)).resolves.toEqual([tv]);
    await ask(TV_ADD_CHANNEL, tv);
    expect(tvs.addTv).toHaveBeenCalledWith(tv);
    await ask(TV_REMOVE_CHANNEL, tv.id);
    expect(tvs.removeTv).toHaveBeenCalledWith(tv.id);
});

test('abrir uma TV pareada conecta', async () => {
    const { tvs, ask } = monta(true);

    await expect(ask(TV_OPEN_CHANNEL, tv)).resolves.toEqual({ ok: true });

    expect(tvs.connect).toHaveBeenCalledWith(tv);
    expect(tvs.pair).not.toHaveBeenCalled();
});

test('abrir uma TV nova começa o pareamento e pede o código', async () => {
    const { tvs, ask } = monta(false);

    await expect(ask(TV_OPEN_CHANNEL, tv)).resolves.toEqual({ ok: true, needsCode: true });

    expect(tvs.pair).toHaveBeenCalledWith(tv);
});

test('passa o código e a tecla, e devolve a mensagem de erro', async () => {
    const { tvs, ask } = monta(true);

    await expect(ask(TV_CONFIRM_CHANNEL, 'A1B2C3')).resolves.toEqual({ ok: true });
    await expect(ask(TV_KEY_CHANNEL, 'mute')).resolves.toEqual({ ok: true });
    expect(tvs.confirmCode).toHaveBeenCalledWith('A1B2C3');
    expect(tvs.sendKey).toHaveBeenCalledWith('mute');

    tvs.sendKey.mockImplementationOnce(() => {
        throw new Error('Conecte-se à TV primeiro');
    });
    await expect(ask(TV_KEY_CHANNEL, 'mute')).resolves.toEqual({ ok: false, error: 'Conecte-se à TV primeiro' });
});
