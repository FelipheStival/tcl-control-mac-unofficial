import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { StorageService } from '../src/main/services/storage.service';
import type { Encryptor } from '../src/shared/interfaces/Encryptor';

const encryptor: Encryptor = {
    isEncryptionAvailable: () => true,
    encryptString: (text) => Buffer.from(Buffer.from(text).map((byte) => byte ^ 0xff)),
    decryptString: (data) => Buffer.from(data.map((byte) => byte ^ 0xff)).toString(),
};

let dir: string;
beforeEach(async () => (dir = await mkdtemp(join(tmpdir(), 'tcl-storage-'))));
afterEach(() => rm(dir, { recursive: true, force: true }));

test('guarda cifrado qualquer dado e devolve igual', async () => {
    const storage = new StorageService<{ key: string }>(join(dir, 'a.bin'), encryptor);

    await storage.save({ key: 'segredo' });

    expect((await readFile(join(dir, 'a.bin'))).toString()).not.toContain('segredo');
    await expect(storage.load()).resolves.toEqual({ key: 'segredo' });
    await storage.clear();
    await expect(storage.load()).resolves.toBeNull();
});
