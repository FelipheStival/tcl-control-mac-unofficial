import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { SessionService } from '../src/main/services/session.service';
import type { Encryptor } from '../src/shared/interfaces/Encryptor';

// no app quem cifra é o safeStorage do Electron; aqui basta não gravar o texto puro
const encryptor: Encryptor = {
    isEncryptionAvailable: () => true,
    encryptString: (text) => Buffer.from(Buffer.from(text).map((byte) => byte ^ 0xff)),
    decryptString: (data) => Buffer.from(data.map((byte) => byte ^ 0xff)).toString(),
};
const session = { user: 'u-1', token: 'tok-secreto' };

let dir: string;
let file: string;

beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'tcl-session-'));
    file = join(dir, 'dados', 'session.bin');
});

afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
});

test('lê de volta a sessão salva', async () => {
    await new SessionService(file, encryptor).save(session);

    await expect(new SessionService(file, encryptor).load()).resolves.toEqual(session);
});

test('não grava o token em texto puro e só o dono lê o arquivo', async () => {
    await new SessionService(file, encryptor).save(session);

    expect((await readFile(file)).toString()).not.toContain('tok-secreto');
    expect((await stat(file)).mode & 0o777).toBe(0o600);
});

test('devolve null quando não há sessão salva', async () => {
    await expect(new SessionService(file, encryptor).load()).resolves.toBeNull();
});

test('devolve null quando o arquivo está corrompido', async () => {
    const service = new SessionService(file, encryptor);
    await service.save(session);
    await writeFile(file, 'lixo');

    await expect(service.load()).resolves.toBeNull();
});

test('apaga a sessão, mesmo que já não exista', async () => {
    const service = new SessionService(file, encryptor);
    await service.save(session);

    await service.clear();
    await service.clear();

    await expect(service.load()).resolves.toBeNull();
});

test('não salva quando a criptografia não está disponível', async () => {
    const service = new SessionService(file, { ...encryptor, isEncryptionAvailable: () => false });

    await expect(service.save(session)).rejects.toThrow('Não foi possível salvar seu acesso');
    await expect(readFile(file)).rejects.toThrow();
});
