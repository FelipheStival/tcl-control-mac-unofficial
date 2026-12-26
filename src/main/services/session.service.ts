import type { Session } from '../../shared/interfaces/Session';
import { StorageService } from './storage.service';

/**
 * Stores the TCL session in an encrypted file.
 */
export class SessionService extends StorageService<Session> {
    /**
     * @returns the session, or null if there is none that can be used
     */
    override async load(): Promise<Session | null> {
        const session = await super.load();
        return session?.user && session?.token ? session : null;
    }
}
