import { createHash } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { AcService } from '../src/main/services/device/ac.service';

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

    await expect(new AcService(fake).list(cloud)).resolves.toEqual([
        { id: '1', name: 'Sala', type: 'Split AC' },
        { id: '2', name: 'Window AC', type: 'Window AC' },
        { id: '3', name: 'Duct', type: 'Duct' },
        { id: '4', name: 'Quarto', type: 'Aparelho' },
    ]);
});

test('assina o pedido com o horário, o nonce e o token', async () => {
    const fake = responde({ data: [] });

    await new AcService(fake).list(cloud);

    const [url, options] = fake.mock.calls[0]!;
    const headers = options!.headers as Record<string, string>;
    expect(url).toBe('https://dev.exemplo/v3/user/get_things');
    expect(headers.accesstoken).toBe('saas-1');
    expect(headers['user-agent']).toBe('Android');
    expect(headers.nonce).toMatch(/^[a-z0-9]{16}$/);
    expect(headers.sign).toBe(createHash('md5').update(`${headers.timestamp}${headers.nonce}saas-1`).digest('hex'));
});

test('informa o erro quando a TCL recusa', async () => {
    await expect(new AcService(responde({}, 401)).list(cloud)).rejects.toThrow('O serviço está indisponível no momento. Tente de novo em instantes');
});

test('informa quando a resposta não traz a lista', async () => {
    await expect(new AcService(responde({ message: 'x' })).list(cloud)).rejects.toThrow(
        'Não foi possível buscar os aparelhos',
    );
});

const credentials = { accessKeyId: 'AKID', secretKey: 'SECRET', sessionToken: 'SESSION' };
const reported = { powerSwitch: 1, targetTemperature: 23, currentTemperature: 27, workMode: 1, windSpeed: 0 };

function monta(state: object, status = 200) {
    const fake = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ state }), { status }));
    const aws = { getCredentials: vi.fn(async () => credentials), sign: vi.fn(() => 'ASSINADO') };
    return { fake, aws, service: new AcService(fake, aws) };
}

test('lê o estado do aparelho com um pedido assinado', async () => {
    const { fake, aws, service } = monta({ reported });

    await expect(service.read(cloud, 'DEV123')).resolves.toEqual({
        power: true,
        temperature: 23,
        roomTemperature: 27,
        mode: 1,
        fan: 0,
        sevenGears: false,
    });

    const [url, options] = fake.mock.calls[0]!;
    const headers = options!.headers as Record<string, string>;
    expect(url).toBe('https://data-ats.iot.eu-central-1.amazonaws.com/things/DEV123/shadow');
    expect(options!.method).toBe('GET');
    expect(headers.Authorization).toBe('ASSINADO');
    expect(headers['x-amz-security-token']).toBe('SESSION');
    expect(headers['x-amz-date']).toMatch(/^\d{8}T\d{6}Z$/);
    expect(aws.sign).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'GET', path: '/things/DEV123/shadow', body: '', service: 'iotdata' }),
    );
});

test('o que foi pedido e ainda não confirmado vale mais que o informado', async () => {
    const { service } = monta({ reported, delta: { targetTemperature: 20, powerSwitch: 0 } });

    await expect(service.read(cloud, 'DEV123')).resolves.toMatchObject({ temperature: 20, power: false });
});

test.each([
    [{ windSpeed: 2, silenceSwitch: 1 }, 1],
    [{ windSpeed: 6, turbo: 1 }, 7],
    [{ windSpeed: 6 }, 6],
    [{ windSpeed7Gear: 3 }, 3],
    [{}, undefined],
])('traduz a ventilação %j', async (wind, level) => {
    const { service } = monta({ reported: wind });

    expect((await service.read(cloud, 'DEV123')).fan).toBe(level);
});

test('avisa quando a Amazon nega o acesso ao aparelho', async () => {
    const { service } = monta({}, 403);

    await expect(service.read(cloud, 'DEV123')).rejects.toThrow('Este aparelho não é compatível ou você não tem acesso a ele');
});

test('envia só o que o aparelho tem, assinando o mesmo corpo que vai no pedido', async () => {
    const { fake, aws, service } = monta({ reported: { powerSwitch: 0, targetTemperature: 23 } });

    await service.send(cloud, 'DEV123', { power: true, temperature: 22, mode: 1 });

    const [url, options] = fake.mock.calls[1]!;
    const body = JSON.parse(String(options!.body));
    expect(url).toBe(
        'https://data-ats.iot.eu-central-1.amazonaws.com/topics/%24aws%2Fthings%2FDEV123%2Fshadow%2Fupdate?qos=1',
    );
    expect(options!.method).toBe('POST');
    expect(body.state.desired).toEqual({ powerSwitch: 1, targetTemperature: 22 });
    expect(body.clientToken).toMatch(/^mobile_\d+$/);
    expect(aws.sign).toHaveBeenLastCalledWith(expect.objectContaining({ body: options!.body, query: 'qos=1' }));
});

test.each([15, 32, 22.5])('não envia temperatura inválida: %s', async (temperature) => {
    const { fake, service } = monta({ reported });

    await expect(service.send(cloud, 'DEV123', { temperature })).rejects.toThrow('entre 16 e 31');
    expect(fake).not.toHaveBeenCalled();
});

const sent = (fake: ReturnType<typeof monta>['fake']) => JSON.parse(String(fake.mock.calls[1]![1]!.body)).state.desired;

test.each([
    [1, { windSpeed: 2, turbo: 0, silenceSwitch: 1 }],
    [4, { windSpeed: 4, turbo: 0, silenceSwitch: 0 }],
    [7, { windSpeed: 6, turbo: 1, silenceSwitch: 0 }],
])('muda a ventilação para o nível %s', async (fan, desired) => {
    const { fake, service } = monta({ reported: { windSpeed: 0, turbo: 0, silenceSwitch: 0 } });

    await service.send(cloud, 'DEV123', { fan });

    expect(sent(fake)).toEqual(desired);
});

test('usa as sete velocidades quando o aparelho tem', async () => {
    const { fake, service } = monta({ reported: { windSpeed7Gear: 2, windSpeedAutoSwitch: 0 } });

    await service.send(cloud, 'DEV123', { fan: 0 });

    expect(sent(fake)).toEqual({ windSpeed7Gear: 0, windSpeedAutoSwitch: 1 });
});

test('devolve o estado como ficará, sem precisar ler de novo', async () => {
    const { fake, service } = monta({ reported });

    await expect(service.send(cloud, 'DEV123', { temperature: 20 })).resolves.toMatchObject({
        temperature: 20,
        power: true,
    });
    expect(fake).toHaveBeenCalledTimes(2);
});

test.each([{ mode: 9 }, { fan: 8 }, { fan: -1 }])('não envia valor desconhecido: %j', async (changes) => {
    const { fake, service } = monta({ reported });

    await expect(service.send(cloud, 'DEV123', changes)).rejects.toThrow('Essa opção não está disponível');
    expect(fake).not.toHaveBeenCalled();
});

test('pede a chave uma vez só para o mesmo acesso à nuvem', async () => {
    const { aws, service } = monta({ reported });

    await service.read(cloud, 'DEV123');
    await service.send(cloud, 'DEV123', { temperature: 22 });

    expect(aws.getCredentials).toHaveBeenCalledTimes(1);
});

// every level the panel offers, as TCL's properties
test.each([
    [0, 0, 0, 0],
    [1, 2, 0, 1],
    [2, 2, 0, 0],
    [3, 3, 0, 0],
    [4, 4, 0, 0],
    [5, 5, 0, 0],
    [6, 6, 0, 0],
    [7, 6, 1, 0],
])('o nível %s vai e volta sem mudar', async (level, windSpeed, turbo, silenceSwitch) => {
    const reported = { windSpeed: 0, turbo: 0, silenceSwitch: 0 };
    const writing = monta({ reported });
    await writing.service.send(cloud, 'DEV123', { fan: level });
    expect(sent(writing.fake)).toEqual({ windSpeed, turbo, silenceSwitch });

    const reading = monta({ reported: { windSpeed, turbo, silenceSwitch } });
    expect((await reading.service.read(cloud, 'DEV123')).fan).toBe(level);
});
