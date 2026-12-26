import type { LoginInput } from '../../shared/interfaces/LoginInput';
import type { DeviceListService } from './device/device-list.service';
import type { SessionService } from './session.service';
import type { AuthService } from './tcl/auth.service';
import type { CloudAccessService } from './tcl/cloud-access.service';

/**
 * The signed-in TCL account: what happens when it is entered or left.
 */
export class AccountService {
    /**
     * @param auth signs in to TCL
     * @param sessions stores the session
     * @param access cloud access of the current account
     * @param list devices that belong to the account
     */
    constructor(
        private readonly auth: Pick<AuthService, 'login'>,
        private readonly sessions: Pick<SessionService, 'save' | 'load' | 'clear'>,
        private readonly access: Pick<CloudAccessService, 'forget'>,
        private readonly list: Pick<DeviceListService, 'clear'>,
    ) {}

    /**
     * Signs in and stores the session.
     *
     * @param input e-mail and password
     * @throws Error if a field is empty or TCL refuses
     */
    async signIn(input: LoginInput): Promise<void> {
        if (!input?.email || !input?.password) {
            throw new Error('Preencha o e-mail e a senha');
        }
        this.access.forget();
        const session = await this.auth.login(input);
        // signing in again to the same account keeps its list
        if ((await this.sessions.load())?.user !== session.user) {
            await this.list.clear();
        }
        await this.sessions.save(session);
    }

    /**
     * Forgets the account and its list.
     */
    async signOut(): Promise<void> {
        this.access.forget();
        await this.list.clear();
        await this.sessions.clear();
    }

    /**
     * @returns whether there is a stored session
     */
    async isSignedIn(): Promise<boolean> {
        return (await this.sessions.load()) !== null;
    }
}
