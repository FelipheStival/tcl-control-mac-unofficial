import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Encryptor } from '../../shared/interfaces/Encryptor';
import type { Session } from '../../shared/interfaces/Session';

/**
 * Stores the TCL session in an encrypted file.
 */
export class SessionService {
    /**
     * @param file path of the session file
     * @param encryptor encrypts and decrypts; in the app, Electron's safeStorage
     */
    constructor(
        private readonly file: string,
        private readonly encryptor: Encryptor,
    ) {}

    /**
     * Encrypts and writes the session, replacing the previous one.
     *
     * @param session user and token returned by the sign-in
     * @throws Error if encryption is unavailable or writing fails
     */
    async save(session: Session): Promise<void> {
        if (!this.encryptor.isEncryptionAvailable()) {
            throw new Error('Criptografia indisponível: a sessão não foi salva');
        }
        await mkdir(dirname(this.file), { recursive: true });
        const data = this.encryptor.encryptString(JSON.stringify(session));
        await writeFile(this.file, data, { mode: 0o600 });
    }

    /**
     * Reads the stored session.
     *
     * @returns the session, or null if there is none that can be read
     */
    async load(): Promise<Session | null> {
        try {
            const data = await readFile(this.file);
            const session = JSON.parse(this.encryptor.decryptString(data));
            return session?.user && session?.token ? session : null;
        } catch {
            return null;
        }
    }

    /**
     * Deletes the stored session, used when signing out.
     */
    async clear(): Promise<void> {
        await rm(this.file, { force: true });
    }
}
