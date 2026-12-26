import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Encryptor } from '../../shared/interfaces/Encryptor';
import type { Session } from '../../shared/interfaces/Session';

/**
 * Guarda a sessão da TCL em um arquivo criptografado.
 */
export class SessionService {
    /**
     * @param file caminho do arquivo da sessão
     * @param encryptor quem cifra e decifra; no app, o safeStorage do Electron
     */
    constructor(
        private readonly file: string,
        private readonly encryptor: Encryptor,
    ) {}

    /**
     * Criptografa e grava a sessão, substituindo a anterior.
     *
     * @param session usuário e token devolvidos pelo login
     * @throws Error se a criptografia não estiver disponível ou a gravação falhar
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
     * Lê a sessão salva.
     *
     * @returns a sessão, ou null se não houver uma que possa ser lida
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
     * Apaga a sessão salva, usado ao sair da conta.
     */
    async clear(): Promise<void> {
        await rm(this.file, { force: true });
    }
}
