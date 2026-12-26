import { NOT_SIGNED_IN } from '../../../shared/constants/errors';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import type { SessionService } from '../session.service';
import type { CloudService } from './cloud.service';

/**
 * Runs requests against the TCL cloud, keeping the access between them.
 */
export class CloudAccessService {
    // kept in memory, so each click does not sign in again
    private access?: CloudSession;

    /**
     * @param sessions where the signed-in session is
     * @param cloud turns a session into access to the cloud
     */
    constructor(
        private readonly sessions: Pick<SessionService, 'load'>,
        private readonly cloud: Pick<CloudService, 'connect'>,
    ) {}

    /**
     * Runs a request. If the kept access fails, gets a new one and tries once more.
     *
     * @param action request that needs the access
     * @returns what the request returns
     * @throws Error if there is no session, or the request fails with a fresh access
     */
    async run<T>(action: (access: CloudSession) => Promise<T>): Promise<T> {
        if (this.access) {
            try {
                return await action(this.access);
            } catch {
                // it may have expired
                this.access = undefined;
            }
        }
        const session = await this.sessions.load();
        if (!session) {
            throw new Error(NOT_SIGNED_IN);
        }
        this.access = await this.cloud.connect(session);
        return action(this.access);
    }

    /**
     * Drops the kept access, used when the account may change.
     */
    forget(): void {
        this.access = undefined;
    }
}
