import { expect, test, vi } from 'vitest';
import { AwsService } from '../src/main/services/aws/aws.service';
import type { SignRequest } from '../src/shared/interfaces/SignRequest';

const jwt = (payload: object) => `cabecalho.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.assinatura`;
const cognitoToken = jwt({ sub: 'eu-central-1:abc' });
const cloud = {
    cloudUrl: 'https://cloud.exemplo',
    deviceUrl: 'https://dev.exemplo',
    region: 'eu-central-1',
    saasToken: 'saas-1',
    cognitoToken,
};
const answer = { Credentials: { AccessKeyId: 'AKID', SecretKey: 'SECRET', SessionToken: 'SESSION' } };

function responde(body: unknown) {
    return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body)));
}

test('troca o token do Cognito por uma chave temporária', async () => {
    const fake = responde(answer);

    await expect(new AwsService(fake).getCredentials(cloud)).resolves.toEqual({
        accessKeyId: 'AKID',
        secretKey: 'SECRET',
        sessionToken: 'SESSION',
    });

    const [url, options] = fake.mock.calls[0]!;
    expect(url).toBe('https://cognito-identity.eu-central-1.amazonaws.com/');
    expect(options!.headers).toEqual({
        'content-type': 'application/x-amz-json-1.1',
        'X-Amz-Target': 'AWSCognitoIdentityService.GetCredentialsForIdentity',
    });
    expect(JSON.parse(String(options!.body))).toEqual({
        IdentityId: 'eu-central-1:abc',
        Logins: { 'cognito-identity.amazonaws.com': cognitoToken },
    });
});

test.each(['sem-pontos', 'a.!!!.c', jwt({})])('recusa um token sem identidade: %s', async (token) => {
    const fake = responde(answer);

    await expect(new AwsService(fake).getCredentials({ ...cloud, cognitoToken: token })).rejects.toThrow(
        'Não foi possível conectar ao aparelho. Tente de novo em instantes',
    );
    expect(fake).not.toHaveBeenCalled();
});

test('não envia o token para um endereço montado com uma região estranha', async () => {
    const fake = responde(answer);

    await expect(new AwsService(fake).getCredentials({ ...cloud, region: 'x.exemplo.com/' })).rejects.toThrow(
        'Não foi possível conectar ao aparelho. Tente de novo em instantes',
    );
    expect(fake).not.toHaveBeenCalled();
});

test('avisa quando a Amazon não devolve a chave', async () => {
    await expect(new AwsService(responde({ message: 'x' })).getCredentials(cloud)).rejects.toThrow(
        'Não foi possível conectar ao aparelho. Tente de novo em instantes',
    );
});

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
    expect(new AwsService().sign(get)).toBe(`${scope}8882bcd25624e761150b67c5e2c06a1da841ac6a15c3a73bca0828b84e720149`);
});

test('assina um envio, com corpo, consulta e caminho já codificado', () => {
    const post: SignRequest = {
        ...get,
        method: 'POST',
        path: '/topics/%24aws%2Fthings%2FDEV123%2Fshadow%2Fupdate',
        query: 'qos=1',
        body: '{"a":1}',
    };

    expect(new AwsService().sign(post)).toBe(`${scope}6398459eb776ab6d96ec9e6a79362b304ca4369b2b25778b4be301e860be1e43`);
});
