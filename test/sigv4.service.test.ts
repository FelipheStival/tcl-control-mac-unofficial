import { expect, test } from 'vitest';
import { SigV4Service } from '../src/main/services/aws/sigv4.service';
import type { SignRequest } from '../src/shared/interfaces/SignRequest';

// fake values; the expected signatures were produced by the C implementation of tcl-control-nx
const get: SignRequest = {
    method: 'GET',
    host: 'data-ats.iot.eu-central-1.amazonaws.com',
    path: '/things/DEV123/shadow',
    query: '',
    body: '',
    region: 'eu-central-1',
    service: 'iotdata',
    credentials: { accessKeyId: 'AKIDEXAMPLE', secretKey: 'SECRETEXAMPLE', sessionToken: 'TOKENEXAMPLE' },
    amzDate: '20260101T120000Z',
};
const scope =
    'AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20260101/eu-central-1/iotdata/aws4_request, ' +
    'SignedHeaders=host;x-amz-date;x-amz-security-token, Signature=';

test('assina uma leitura', () => {
    expect(new SigV4Service().sign(get)).toBe(`${scope}8882bcd25624e761150b67c5e2c06a1da841ac6a15c3a73bca0828b84e720149`);
});

test('assina um envio, com corpo, consulta e caminho já codificado', () => {
    const post: SignRequest = {
        ...get,
        method: 'POST',
        path: '/topics/%24aws%2Fthings%2FDEV123%2Fshadow%2Fupdate',
        query: 'qos=1',
        body: '{"a":1}',
    };

    expect(new SigV4Service().sign(post)).toBe(`${scope}6398459eb776ab6d96ec9e6a79362b304ca4369b2b25778b4be301e860be1e43`);
});
