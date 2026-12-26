import { createHash } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { DeviceService } from '../src/main/services/tcl/device.service';

const cloud = {
    cloudUrl: 'https://cloud.exemplo',
    deviceUrl: 'https://dev.exemplo',
    region: 'eu-central-1',
    saasToken: 'saas-1',
    cognitoToken: 'cog-1',
};

function responde(body: unknown, status = 200) {
    return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
}

test('lista só os aparelhos de ar-condicionado', async () => {
    const fake = responde({
        data: [
            { device_id: '1', device_name: 'Split AC', nick_name: 'Sala' },
            { deviceId: '2', deviceName: 'Window AC' },
            { device_id: '3', device_name: 'Duct', nick_name: '' },
            { device_id: '4', device_name: 'Aparelho', category: 'ac', nick_name: 'Quarto' },
            { device_id: '5', device_name: 'TV' },
            { device_id: '6', device_name: 'Dehumidifier', category: 'AC' },
            { device_id: '7', device_name: 'Breeva A3' },
        ],
    });

    await expect(new DeviceService(fake).list(cloud)).resolves.toEqual([
        { id: '1', name: 'Sala', type: 'Split AC' },
        { id: '2', name: 'Window AC', type: 'Window AC' },
        { id: '3', name: 'Duct', type: 'Duct' },
        { id: '4', name: 'Quarto', type: 'Aparelho' },
    ]);
});

test('assina o pedido com o horário, o nonce e o token', async () => {
    const fake = responde({ data: [] });

    await new DeviceService(fake).list(cloud);

    const [url, options] = fake.mock.calls[0]!;
    const headers = options!.headers as Record<string, string>;
    expect(url).toBe('https://dev.exemplo/v3/user/get_things');
    expect(headers.accesstoken).toBe('saas-1');
    expect(headers['user-agent']).toBe('Android');
    expect(headers.nonce).toMatch(/^[a-z0-9]{16}$/);
    expect(headers.sign).toBe(createHash('md5').update(`${headers.timestamp}${headers.nonce}saas-1`).digest('hex'));
});

test('informa o erro quando a TCL recusa', async () => {
    await expect(new DeviceService(responde({}, 401)).list(cloud)).rejects.toThrow('Erro do servidor: HTTP 401');
});

test('informa quando a resposta não traz a lista', async () => {
    await expect(new DeviceService(responde({ message: 'x' })).list(cloud)).rejects.toThrow(
        'A TCL respondeu algo inesperado',
    );
});
