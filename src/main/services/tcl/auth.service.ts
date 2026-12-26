// Unofficial protocol, based on github.com/nemesa/ha-tcl-home-unofficial-integration
import { createHash } from 'node:crypto';
import { LOGIN_URL } from '../../../shared/constants/tcl';
import type { LoginInput } from '../../../shared/interfaces/LoginInput';
import type { Session } from '../../../shared/interfaces/Session';

/**
 * Authentication against a TCL Home account.
 */
export class AuthService {
    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(private readonly fetchFn: typeof fetch = fetch) {}

    /**
     * Signs in to TCL. The password is not stored.
     *
     * @param input e-mail and password of the TCL Home account
     * @returns the session, with user and token
     * @throws Error if there is no network or TCL rejects the sign-in
     */
    async login(input: LoginInput): Promise<Session> {
        const response = await this.sendLogin(input);
        if (!response.ok) {
            throw new Error(`Erro da TCL: HTTP ${response.status}`);
        }

        const data = await response.json().catch(() => null);
        if (!data) {
            throw new Error('A TCL respondeu algo inesperado');
        }
        if (data.status !== 1) {
            throw new Error(`Login recusado (status ${data.status}) ${data.msg ?? data.message ?? ''}`.trim());
        }
        if (!data.token || !data.user?.username) {
            throw new Error('A TCL não devolveu a sessão');
        }

        return { user: data.user.username, token: data.token };
    }

    /**
     * Sends the sign-in request, identifying itself as the TCL Android app.
     *
     * @param input e-mail and password of the TCL Home account
     * @returns the raw HTTP response
     * @throws Error if TCL cannot be reached
     */
    private async sendLogin(input: LoginInput): Promise<Response> {
        const fetchFn = this.fetchFn;
        try {
            return await fetchFn(LOGIN_URL, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json; charset=UTF-8',
                    'user-agent': 'Android',
                    th_platform: 'android',
                    th_version: '4.8.1',
                    // the misspelling is part of the protocol
                    th_appbulid: '830',
                },
                body: JSON.stringify({
                    equipment: 2,
                    password: createHash('md5').update(input.password).digest('hex'),
                    osType: 1,
                    username: input.email,
                    clientVersion: '4.8.1',
                    osVersion: '6.0',
                    deviceModel: 'AndroidAndroid SDK built for x86',
                    captchaRule: 2,
                    channel: 'app',
                }),
                signal: AbortSignal.timeout(15_000),
            });
        } catch {
            throw new Error('Sem conexão com a TCL');
        }
    }
}
