import { expect, test, vi } from 'vitest';
import { AwsService } from '../src/main/services/aws/aws.service';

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
        'Token da nuvem inválido',
    );
    expect(fake).not.toHaveBeenCalled();
});

test('não envia o token para um endereço montado com uma região estranha', async () => {
    const fake = responde(answer);

    await expect(new AwsService(fake).getCredentials({ ...cloud, region: 'x.exemplo.com/' })).rejects.toThrow(
        'Região da nuvem inválida',
    );
    expect(fake).not.toHaveBeenCalled();
});

test('avisa quando a Amazon não devolve a chave', async () => {
    await expect(new AwsService(responde({ message: 'x' })).getCredentials(cloud)).rejects.toThrow(
        'A Amazon não devolveu a chave',
    );
});
