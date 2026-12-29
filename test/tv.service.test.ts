import { TvApp } from '../src/shared/enums/TvApp';
import { TvKey } from '../src/shared/enums/TvKey';
import { EventEmitter } from 'node:events';
import { afterEach, expect, test, vi } from 'vitest';
import { TvService } from '../src/main/services/device/tv.service';
import type { TvCertificate } from '../src/shared/interfaces/TvCertificate';

afterEach(() => vi.useRealTimers());

const tv = { id: 'Sala TV', name: 'Sala TV', host: '192.168.0.20' };
const certificate = { key: 'CHAVE', cert: 'CERT' };

// behaves like the library: asks for the code when there is no certificate
class FakeRemote extends EventEmitter {
    sendKey = vi.fn();
    sendAppLink = vi.fn();
    sendText = vi.fn();
    stop = vi.fn();
    getCertificate = () => certificate;
    private finish!: (ok: boolean) => void;

    constructor(
        private readonly paired: boolean,
        private readonly reachable: boolean,
    ) {
        super();
    }

    start() {
        return new Promise<boolean>((resolve) => {
            this.finish = resolve;
            queueMicrotask(() => {
                if (!this.reachable) return resolve(false);
                if (!this.paired) return void this.emit('secret');
                resolve(true);
                this.emit('ready');
            });
        });
    }

    sendCode = vi.fn((code: string) => {
        const right = code === 'A1B2C3';
        this.finish(right);
        if (right) queueMicrotask(() => this.emit('ready'));
        return right;
    });
}

function monta({ saved = {} as Record<string, TvCertificate>, reachable = true, services = [] as object[], known = [] as object[] } = {}) {
    let stored: Record<string, TvCertificate> = saved;
    const storage = {
        load: vi.fn(async () => stored),
        save: vi.fn(async (data: Record<string, TvCertificate>) => void (stored = data)),
    };
    let list: any = known.length ? known : null;
    const tvs = {
        load: vi.fn(async () => list),
        save: vi.fn(async (next: unknown) => void (list = next)),
    };
    const update = vi.fn();
    const remotes: FakeRemote[] = [];
    const createRemote = vi.fn((_host: string, options: { cert?: TvCertificate }) => {
        const remote = new FakeRemote(options.cert !== undefined, reachable);
        remotes.push(remote);
        return remote;
    });
    const bonjour = {
        find: vi.fn((_options: object, onUp: (service: object) => void) => {
            services.forEach(onUp);
            return { stop: vi.fn(), update };
        }),
        destroy: vi.fn(),
    };
    const service = new TvService(storage, tvs, createRemote, () => bonjour);
    return { service, storage, tvs, update, remotes, createRemote, bonjour, stored: () => stored };
}

test('procura as TVs que se anunciam na rede, com o endereço IPv4 e sem repetir', async () => {
    vi.useFakeTimers();
    const announced = { name: 'Sala TV', addresses: ['fe80::1', '192.168.0.20'] };
    const { service, bonjour } = monta({ services: [announced, announced, { name: 'Sem IPv4', addresses: ['fe80::2'] }] });

    const found = service.discoverLocalTvs();
    await vi.advanceTimersByTimeAsync(3000);

    await expect(found).resolves.toEqual([tv]);
    expect(bonjour.find.mock.calls[0]![0]).toEqual({ type: 'androidtvremote2' });
    expect(bonjour.destroy).toHaveBeenCalled();
});

test('pareia pelo código, guarda o certificado e já fica conectado', async () => {
    const { service, remotes, stored } = monta();

    await service.pair(tv);
    await service.confirmCode(' a1b2c3 ');
    service.sendKey(TvKey.VolumeUp);

    expect(stored()).toEqual({ 'Sala TV': certificate });
    expect(remotes[0]!.sendKey).toHaveBeenCalledWith(24);
});

test('código errado não guarda nada', async () => {
    const { service, remotes, storage } = monta();
    await service.pair(tv);

    await expect(service.confirmCode('000000')).rejects.toThrow('Código incorreto');

    expect(storage.save).not.toHaveBeenCalled();
    expect(remotes[0]!.stop).toHaveBeenCalled();
});

test('não envia à TV um código com formato errado', async () => {
    const { service, remotes } = monta();
    await service.pair(tv);

    await expect(service.confirmCode('12')).rejects.toThrow('6 letras e números');

    expect(remotes[0]!.sendCode).not.toHaveBeenCalled();
});

test('conecta a uma TV já pareada sem pedir código', async () => {
    const { service, createRemote, remotes } = monta({ saved: { 'Sala TV': certificate } });

    await service.connect(tv);
    service.sendKey(TvKey.Home);

    expect(createRemote.mock.calls[0]![1].cert).toEqual(certificate);
    expect(remotes[0]!.sendKey).toHaveBeenCalledWith(3);
});

test('pede o pareamento quando a TV ainda não é conhecida', async () => {
    const { service } = monta();

    await expect(service.connect(tv)).rejects.toThrow('Pareie a TV antes');
});

test.each(['pair', 'connect'] as const)('%s avisa quando a TV não responde', async (action) => {
    const { service, remotes } = monta({ saved: { 'Sala TV': certificate }, reachable: false });
    // pairing only happens without a certificate
    const target = action === 'pair' ? { ...tv, id: 'Outra' } : tv;

    await expect(service[action](target)).rejects.toThrow('Não foi possível conectar à TV');

    expect(remotes[0]!.stop).toHaveBeenCalled();
});

test('não envia tecla sem estar conectado', () => {
    expect(() => monta().service.sendKey(TvKey.Ok)).toThrow('Conecte-se à TV');
});

test('esquece o certificado quando a TV desfaz o pareamento', async () => {
    const { service, remotes, stored } = monta({ saved: { 'Sala TV': certificate } });
    await service.connect(tv);

    remotes[0]!.emit('unpaired');

    await vi.waitFor(() => expect(stored()).toEqual({}));
    expect(() => service.sendKey(TvKey.Ok)).toThrow('Conecte-se à TV');
});

test('sabe quais TVs já foram pareadas', async () => {
    const { service } = monta({ saved: { 'Sala TV': certificate } });

    await expect(service.isPaired(tv)).resolves.toBe(true);
    await expect(service.isPaired({ ...tv, id: 'Outra' })).resolves.toBe(false);
});

test('a busca traz só as TVs novas e atualiza o endereço das que já estão na lista', async () => {
    vi.useFakeTimers();
    const quarto = { id: 'Quarto', name: 'Quarto', host: '192.168.0.30' };
    const { service } = monta({
        known: [{ ...tv, host: '192.168.0.99' }],
        services: [
            { name: 'Sala TV', addresses: ['192.168.0.20'] },
            { name: 'Quarto', addresses: ['192.168.0.30'] },
        ],
    });

    const found = service.discoverLocalTvs();
    await vi.advanceTimersByTimeAsync(3000);

    await expect(found).resolves.toEqual([quarto]);
    await expect(service.savedTvs()).resolves.toEqual([tv]);
});

test('adiciona uma TV à lista, sem repetir', async () => {
    const { service } = monta();

    await service.addTv(tv);
    await service.addTv(tv);

    await expect(service.savedTvs()).resolves.toEqual([tv]);
});

test('pergunta de novo na rede enquanto espera', async () => {
    vi.useFakeTimers();
    const { service, update } = monta();

    const found = service.discoverLocalTvs();
    await vi.advanceTimersByTimeAsync(3000);
    await found;

    expect(update).toHaveBeenCalledTimes(2);
});

test('remove uma TV da lista sem desfazer o pareamento', async () => {
    const { service, storage } = monta({ known: [tv], saved: { 'Sala TV': certificate } });

    await service.removeTv('Sala TV');

    await expect(service.savedTvs()).resolves.toEqual([]);
    expect(storage.save).not.toHaveBeenCalled();
});

test('abrir conecta uma TV pareada, ou pede o código de uma nova', async () => {
    const { service, createRemote } = monta({ saved: { 'Sala TV': certificate } });

    await expect(service.open(tv)).resolves.toBe(false);
    await expect(service.open({ ...tv, id: 'Outra' })).resolves.toBe(true);

    expect(createRemote.mock.calls[0]![1].cert).toEqual(certificate);
    expect(createRemote.mock.calls[1]![1].cert).toBeUndefined();
});

test('sabe se a TV está ligada pelo aviso dela, e esquece ao desconectar', async () => {
    const { service, remotes } = monta({ saved: { [tv.id]: certificate } });
    await service.connect(tv);
    expect(service.isOn()).toBeUndefined();

    remotes[0]!.emit('powered', false);
    expect(service.isOn()).toBe(false);
    remotes[0]!.emit('powered', true);
    expect(service.isOn()).toBe(true);

    service.disconnect();
    expect(service.isOn()).toBeUndefined();
});

test('abre um app pelo link dele, só os que conhece', async () => {
    const { service, remotes } = monta({ saved: { [tv.id]: certificate } });
    expect(() => service.openApp(TvApp.Netflix)).toThrow('Conecte-se à TV primeiro');
    await service.connect(tv);

    service.openApp(TvApp.Netflix);
    expect(remotes[0]!.sendAppLink).toHaveBeenCalledWith('netflix://');

    expect(() => service.openApp(99 as TvApp)).toThrow('App desconhecido');
});

test('digita o texto na TV, sem os espaços das pontas e nunca vazio', async () => {
    const { service, remotes } = monta({ saved: { [tv.id]: certificate } });
    expect(() => service.sendText('oi')).toThrow('Conecte-se à TV primeiro');
    await service.connect(tv);

    service.sendText('  dark  ');
    service.sendText('   ');

    expect(remotes[0]!.sendText.mock.calls).toEqual([['dark']]);
});
