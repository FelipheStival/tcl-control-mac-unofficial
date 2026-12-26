import emitter from 'log/lib/emitter.js';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TvService } from '../src/main/services/device/tv.service';
import { HttpService } from '../src/main/services/http/http.service';
import { LogService } from '../src/main/services/log.service';
import { StorageService } from '../src/main/services/storage.service';
import { AuthService } from '../src/main/services/tcl/auth.service';

let lines: string[];
const listener = ({ logger, messageTokens }: any) =>
    lines.push(`${logger.level} ${logger.namespace}: ${messageTokens.join(' ')}`);
beforeEach(() => {
    lines = [];
    emitter.on('log', listener);
});
afterEach(() => void emitter.off('log', listener));

const dnsError = () => new TypeError('fetch failed', { cause: Object.assign(new Error('getaddrinfo ENOTFOUND x'), { code: 'ENOTFOUND' }) });
const offline = (async () => {
    throw dnsError();
}) as typeof fetch;

test('descreve o erro com o nome, a mensagem e a causa', () => {
    expect(LogService.describe(dnsError())).toBe('TypeError: fetch failed (ENOTFOUND: getaddrinfo ENOTFOUND x)');
    expect(LogService.describe(undefined)).toBe('no detail');
});

test('não repete a mensagem de um JSON inválido, que pode trazer o conteúdo do arquivo', () => {
    expect(LogService.describe(new SyntaxError('Unexpected token "tok-123"'))).toBe('SyntaxError');
});

test('registra a causa quando um pedido ou o login não sai do Mac', async () => {
    await expect(new HttpService(offline).get('https://cloud.exemplo/a?x=1')).rejects.toThrow('Sem conexão');
    await expect(new AuthService(offline).login({ email: 'a@b.com', password: 'x' })).rejects.toThrow('Sem conexão');

    expect(lines).toEqual([
        'error http: GET cloud.exemplo: TypeError: fetch failed (ENOTFOUND: getaddrinfo ENOTFOUND x)',
        'error auth: login: TypeError: fetch failed (ENOTFOUND: getaddrinfo ENOTFOUND x)',
    ]);
});

test('registra o erro que a biblioteca da TV informa e a falha ao conectar', async () => {
    const listeners: Record<string, (value?: unknown) => void> = {};
    const remote = {
        on: (event: string, fn: (value?: unknown) => void) => (listeners[event] = fn),
        start: async () => {
            listeners.error!(Object.assign(new Error('recusado'), { code: 'ECONNREFUSED' }));
            throw new Error('handshake');
        },
        stop() {},
    };
    const storage = { load: async () => ({ sala: {} }), save: async () => {} } as any;
    const tvs = new TvService(storage, storage, () => remote as any);

    await expect(tvs.connect({ id: 'sala', name: 'sala', host: '10.0.0.2' })).rejects.toThrow('Não foi possível');

    expect(lines).toEqual(['error tv: connection: ECONNREFUSED: recusado', 'error tv: no answer: Error: handshake']);
});

test('registra quando um arquivo existe mas não pode ser lido, e não quando ele falta', async () => {
    const encryptor = {
        isEncryptionAvailable: () => true,
        encryptString: (text: string) => Buffer.from(text),
        decryptString: vi.fn(() => {
            throw new Error('chave errada');
        }),
    };
    await new StorageService('test/nao-existe.bin', encryptor).load();
    expect(lines).toEqual([]);

    await new StorageService('package.json', encryptor).load();
    expect(lines).toEqual(['error storage: package.json: Error: chave errada']);
});
