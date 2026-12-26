import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import log from 'log';
import type { Encryptor } from '../../shared/interfaces/Encryptor';
import { LogService } from './log.service';

/**
 * Keeps one piece of data in an encrypted file.
 */
export class StorageService<T> {
    /**
     * @param file path of the file
     * @param encryptor encrypts and decrypts; in the app, Electron's safeStorage
     */
    constructor(
        private readonly file: string,
        private readonly encryptor: Encryptor,
    ) {}

    /**
     * Encrypts and writes the data, replacing the previous one.
     *
     * @param data anything that can become JSON
     * @throws Error if encryption is unavailable or writing fails
     */
    async save(data: T): Promise<void> {
        if (!this.encryptor.isEncryptionAvailable()) {
            throw new Error('Não foi possível salvar seu acesso neste Mac');
        }
        await mkdir(dirname(this.file), { recursive: true });
        const encrypted = this.encryptor.encryptString(JSON.stringify(data));
        await writeFile(this.file, encrypted, { mode: 0o600 });
    }

    /**
     * @returns the stored data, or null if there is none that can be read
     */
    async load(): Promise<T | null> {
        try {
            return JSON.parse(this.encryptor.decryptString(await readFile(this.file)));
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
                log.get('storage').error(`${basename(this.file)}: ${LogService.describe(error)}`);
            }
            return null;
        }
    }

    /**
     * Deletes the file, if it exists.
     */
    async clear(): Promise<void> {
        await rm(this.file, { force: true });
    }
}
