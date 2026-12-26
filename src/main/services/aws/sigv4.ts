import { createHash, createHmac } from 'node:crypto';
import type { SignRequest } from '../../../shared/interfaces/SignRequest';

const ALGORITHM = 'AWS4-HMAC-SHA256';
const SIGNED_HEADERS = 'host;x-amz-date;x-amz-security-token';

const sha256 = (data: string) => createHash('sha256').update(data).digest('hex');
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest();

/** AWS rule for services other than S3: the path, already encoded as in the URL, is encoded again. */
function encodePath(path: string): string {
    return path
        .split('/')
        .map((part) =>
            encodeURIComponent(part).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`),
        )
        .join('/');
}

/**
 * AWS Signature Version 4. The secret key is only used to compute the signature, never sent.
 *
 * @param request what will be sent, the temporary credentials and the date (20260101T120000Z)
 * @returns the value of the Authorization header
 */
export function signRequest(request: SignRequest): string {
    const { method, host, path, query, body, region, service, credentials, amzDate } = request;
    const date = amzDate.slice(0, 8);

    const canonicalRequest = [
        method,
        encodePath(path),
        query,
        `host:${host}`,
        `x-amz-date:${amzDate}`,
        `x-amz-security-token:${credentials.sessionToken}`,
        '',
        SIGNED_HEADERS,
        sha256(body),
    ].join('\n');

    const scope = `${date}/${region}/${service}/aws4_request`;
    const stringToSign = [ALGORITHM, amzDate, scope, sha256(canonicalRequest)].join('\n');

    // the signing key is derived step by step: date, region, service
    const signingKey = [date, region, service, 'aws4_request'].reduce<string | Buffer>(
        hmac,
        `AWS4${credentials.secretKey}`,
    );
    const signature = hmac(signingKey, stringToSign).toString('hex');

    return `${ALGORITHM} Credential=${credentials.accessKeyId}/${scope}, SignedHeaders=${SIGNED_HEADERS}, Signature=${signature}`;
}
