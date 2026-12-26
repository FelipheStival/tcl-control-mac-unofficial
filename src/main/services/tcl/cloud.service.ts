import { APP_ID, CLOUD_URLS_URL } from '../../../shared/constants/tcl';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import type { Session } from '../../../shared/interfaces/Session';
import { postJson } from './http';

/**
 * Turns a signed-in session into access to the TCL cloud.
 */
export class CloudService {
    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(private readonly fetchFn: typeof fetch = fetch) {}

    /**
     * Finds the cloud addresses for the account and gets fresh cloud tokens.
     *
     * @param session user and token returned by the sign-in
     * @returns addresses, region and tokens
     * @throws Error if the session expired or TCL cannot be reached
     */
    async connect(session: Session): Promise<CloudSession> {
        const urls = await postJson(this.fetchFn, CLOUD_URLS_URL, { ssoId: session.user, ssoToken: session.token });
        const { cloud_url: cloudUrl, device_url: deviceUrl, cloud_region: region } = urls.data ?? {};
        // the token is sent to these addresses, so only https is accepted
        if (!cloudUrl?.startsWith('https://') || !deviceUrl?.startsWith('https://') || !region) {
            throw new Error('A TCL não devolveu o endereço da nuvem');
        }

        const tokens = await postJson(this.fetchFn, `${cloudUrl}/v3/auth/refresh_tokens`, {
            userId: session.user,
            ssoToken: session.token,
            appId: APP_ID,
        });
        const saasToken = tokens.data?.saas_token ?? tokens.data?.saasToken;
        const cognitoToken = tokens.data?.cognito_token ?? tokens.data?.cognitoToken;
        if (!saasToken || !cognitoToken) {
            throw new Error('Sessão expirada: entre de novo');
        }

        return { cloudUrl, deviceUrl, region, saasToken, cognitoToken };
    }
}
