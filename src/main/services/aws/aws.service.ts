import type { AwsCredentials } from '../../../shared/interfaces/AwsCredentials';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import { HttpService } from '../http/http.service';

/**
 * Access to Amazon on behalf of the signed-in TCL account.
 */
export class AwsService {
    private readonly http: HttpService;

    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(fetchFn: typeof fetch = fetch) {
        this.http = new HttpService(fetchFn);
    }

    /**
     * Exchanges the Cognito token for a temporary key. The key is short-lived and never saved.
     *
     * @param cloud access returned by CloudService
     * @returns the temporary credentials used to sign requests
     * @throws Error if the token or region is invalid, or Amazon refuses
     */
    async getCredentials(cloud: CloudSession): Promise<AwsCredentials> {
        // the region becomes part of the address that receives the token
        if (!/^[a-z0-9-]+$/.test(cloud.region)) {
            throw new Error('Região da nuvem inválida');
        }

        const answer = await this.http.post(
            `https://cognito-identity.${cloud.region}.amazonaws.com/`,
            {
                IdentityId: this.identityId(cloud.cognitoToken),
                Logins: { 'cognito-identity.amazonaws.com': cloud.cognitoToken },
            },
            {
                'content-type': 'application/x-amz-json-1.1',
                'X-Amz-Target': 'AWSCognitoIdentityService.GetCredentialsForIdentity',
            },
        );

        const { AccessKeyId: accessKeyId, SecretKey: secretKey, SessionToken: sessionToken } = answer.Credentials ?? {};
        if (!accessKeyId || !secretKey || !sessionToken) {
            throw new Error('A Amazon não devolveu a chave');
        }
        return { accessKeyId, secretKey, sessionToken };
    }

    /**
     * @param token Cognito token, a JWT
     * @returns the "sub" field inside the token, which identifies the account at Cognito
     * @throws Error if the token cannot be read
     */
    private identityId(token: string): string {
        try {
            const payload = Buffer.from(token.split('.')[1]!, 'base64url').toString();
            const { sub } = JSON.parse(payload);
            if (sub) return sub;
        } catch {
            // falls through to the error below
        }
        throw new Error('Token da nuvem inválido');
    }
}
