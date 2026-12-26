import { createHash, createHmac } from 'node:crypto';
import { ALGORITHM, SIGNED_HEADERS } from '../../../shared/constants/aws';
import type { SignRequest } from '../../../shared/interfaces/SignRequest';

/**
 * AWS Signature Version 4.
 */
export class SigV4Service {
    /**
     * Signs a request. The secret key is only used to compute the signature, never sent.
     *
     * @param request what will be sent, the temporary credentials and the date (20260101T120000Z)
     * @returns the value of the Authorization header
     */
    sign(request: SignRequest): string {
        const { region, service, credentials, amzDate } = request;
        const date = amzDate.slice(0, 8);
        const scope = `${date}/${region}/${service}/aws4_request`;
        const stringToSign = [ALGORITHM, amzDate, scope, this.sha256(this.canonicalRequest(request))].join('\n');

        // the signing key is derived step by step: date, region, service
        const signingKey = [date, region, service, 'aws4_request'].reduce<string | Buffer>(
            (key, data) => this.hmac(key, data),
            `AWS4${credentials.secretKey}`,
        );
        const signature = this.hmac(signingKey, stringToSign).toString('hex');

        return `${ALGORITHM} Credential=${credentials.accessKeyId}/${scope}, SignedHeaders=${SIGNED_HEADERS}, Signature=${signature}`;
    }

    /**
     * @param request what will be sent
     * @returns the request written in the single format AWS also builds on its side
     */
    private canonicalRequest(request: SignRequest): string {
        const { method, host, path, query, body, credentials, amzDate } = request;
        return [
            method,
            this.encodePath(path),
            query,
            `host:${host}`,
            `x-amz-date:${amzDate}`,
            `x-amz-security-token:${credentials.sessionToken}`,
            '',
            SIGNED_HEADERS,
            this.sha256(body),
        ].join('\n');
    }

    /**
     * AWS rule for services other than S3: the path, already encoded as in the URL, is encoded again.
     *
     * @param path path as it goes in the URL
     * @returns the encoded path
     */
    private encodePath(path: string): string {
        return path
            .split('/')
            .map((part) =>
                encodeURIComponent(part).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`),
            )
            .join('/');
    }

    /**
     * @param data text to hash
     * @returns the SHA-256 hash in hexadecimal
     */
    private sha256(data: string): string {
        return createHash('sha256').update(data).digest('hex');
    }

    /**
     * @param key secret or previously derived key
     * @param data text to authenticate
     * @returns the HMAC-SHA256 bytes
     */
    private hmac(key: string | Buffer, data: string): Buffer {
        return createHmac('sha256', key).update(data).digest();
    }
}
