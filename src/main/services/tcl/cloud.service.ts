import { SESSION_EXPIRED } from '../../../shared/constants/errors';
import { APP_ID, CLOUD_URLS_URL, TCL_HEADERS } from '../../../shared/constants/tcl';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import type { Session } from '../../../shared/interfaces/Session';
import { HttpService } from '../http/http.service';

/**
 * Turns a signed-in session into access to the TCL cloud.
 */
export class CloudService {
    private readonly http: HttpService;

    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(fetchFn: typeof fetch = fetch) {
        this.http = new HttpService(fetchFn);
    }

    /**
     * Finds the cloud addresses for the account and gets fresh cloud tokens.
     *
     * @param session user and token returned by the sign-in
     * @returns addresses, region and tokens
     * @throws Error if the session expired or TCL cannot be reached
     */
    async connect(session: Session): Promise<CloudSession> {
        try {
            return await this.access(session);
        } catch (error) {
            if (error instanceof Error && error.cause === 401) {
                throw new Error(SESSION_EXPIRED);
            }
            throw error;
        }
    }

    /**
     * @param session user and token returned by the sign-in
     * @returns addresses, region and tokens
     */
    private async access(session: Session): Promise<CloudSession> {
        const urls = await this.http.post(
            CLOUD_URLS_URL,
            { ssoId: session.user, ssoToken: session.token },
            TCL_HEADERS,
        );
        const { cloud_url: cloudUrl, device_url: deviceUrl, cloud_region: region } = urls.data ?? {};
        // the token is sent to these addresses, so only https is accepted
        if (!cloudUrl?.startsWith('https://') || !deviceUrl?.startsWith('https://') || !region) {
            throw new Error('Não foi possível conectar à sua conta. Tente de novo em instantes');
        }

        const tokens = await this.http.post(
            `${cloudUrl}/v3/auth/refresh_tokens`,
            { userId: session.user, ssoToken: session.token, appId: APP_ID },
            TCL_HEADERS,
        );
        const saasToken = tokens.data?.saas_token ?? tokens.data?.saasToken;
        const cognitoToken = tokens.data?.cognito_token ?? tokens.data?.cognitoToken;
        if (!saasToken || !cognitoToken) {
            throw new Error(SESSION_EXPIRED);
        }

        return { cloudUrl, deviceUrl, region, saasToken, cognitoToken };
    }
}
