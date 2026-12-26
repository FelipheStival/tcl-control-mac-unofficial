import { expect, test, vi } from 'vitest';
import { CloudService } from '../src/main/services/tcl/cloud.service';

const session = { user: 'u-1', token: 'tok-123' };
const urls = { data: { cloud_url: 'https://cloud.exemplo', device_url: 'https://dev.exemplo', cloud_region: 'eu-central-1' } };

function respostas(...bodies: unknown[]) {
    const fake = vi.fn<typeof fetch>();
    for (const body of bodies) fake.mockResolvedValueOnce(new Response(JSON.stringify(body)));
    return fake;
}

test('busca os endereços e depois os tokens da nuvem', async () => {
    const fake = respostas(urls, { data: { saas_token: 'saas-1', cognito_token: 'cog-1' } });

    await expect(new CloudService(fake).connect(session)).resolves.toEqual({
        cloudUrl: 'https://cloud.exemplo',
        deviceUrl: 'https://dev.exemplo',
        region: 'eu-central-1',
        saasToken: 'saas-1',
        cognitoToken: 'cog-1',
    });
    expect(fake.mock.calls[0]![0]).toBe('https://prod-center.aws.tcljd.com/v3/global/cloud_url_get');
    expect(JSON.parse(String(fake.mock.calls[0]![1]?.body))).toEqual({ ssoId: 'u-1', ssoToken: 'tok-123' });
    expect(fake.mock.calls[1]![0]).toBe('https://cloud.exemplo/v3/auth/refresh_tokens');
    expect(JSON.parse(String(fake.mock.calls[1]![1]?.body))).toEqual({
        userId: 'u-1',
        ssoToken: 'tok-123',
        appId: 'wx6e1af3fa84fbe523',
    });
});

test('avisa que a sessão expirou quando não vêm os tokens', async () => {
    const fake = respostas(urls, { data: {} });

    await expect(new CloudService(fake).connect(session)).rejects.toThrow('Sua sessão expirou. Entre de novo');
});

test('não envia o token para um endereço que não seja https', async () => {
    const fake = respostas({ data: { ...urls.data, cloud_url: 'http://cloud.exemplo' } });

    await expect(new CloudService(fake).connect(session)).rejects.toThrow('Não foi possível conectar à sua conta');
    expect(fake).toHaveBeenCalledTimes(1);
});

test('um 401 da TCL também é sessão vencida', async () => {
    const fake = vi.fn<typeof fetch>(async () => new Response('{}', { status: 401 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(new CloudService(fake).connect(session)).rejects.toThrow('Sua sessão expirou. Entre de novo');
});
