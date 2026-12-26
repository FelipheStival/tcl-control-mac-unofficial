import type { IpcMain } from 'electron';
import { expect, test, vi } from 'vitest';
import { registerIpc } from '../src/main/ipc/ipc';
import { AccountService } from '../src/main/services/account.service';
import { DeviceListService } from '../src/main/services/device/device-list.service';
import { CloudAccessService } from '../src/main/services/tcl/cloud-access.service';
import { DEVICES_CHANNEL, READ_CHANNEL, SEND_CHANNEL, LOGIN_CHANNEL, LOGOUT_CHANNEL, SESSION_CHANNEL, DEVICES_ADD_CHANNEL, DEVICES_SEARCH_CHANNEL, DEVICES_REMOVE_CHANNEL } from '../src/shared/constants/ipc';
import type { LoginInput } from '../src/shared/interfaces/LoginInput';

const input = { email: 'pessoa@exemplo.com', password: 'abc' };
const session = { user: 'u-1', token: 'tok-secreto' };

const cloudSession = {
    cloudUrl: 'https://cloud.exemplo',
    deviceUrl: 'https://dev.exemplo',
    region: 'eu-central-1',
    saasToken: 'saas-1',
    cognitoToken: 'cog-1',
};
const device = { id: '1', name: 'Sala', type: 'Split AC' };

function monta() {
    const handlers = new Map<string, Parameters<IpcMain['handle']>[1]>();
    const auth = { login: vi.fn(async () => session) };
    const sessions = {
        save: vi.fn(async () => {}),
        load: vi.fn(async (): Promise<typeof session | null> => session),
        clear: vi.fn(async () => {}),
    };
    const cloud = { connect: vi.fn(async () => cloudSession) };
    const devices = {
        list: vi.fn(async () => [device]),
        read: vi.fn(async () => ({ power: true })),
        send: vi.fn(async () => ({ power: false })),
    };
    let stored: (typeof device)[] | null = null;
    const saved = {
        load: vi.fn(async () => stored),
        save: vi.fn(async (list: (typeof device)[]) => void (stored = list)),
        clear: vi.fn(async () => void (stored = null)),
    };
    const access = new CloudAccessService(sessions, cloud);
    const list = new DeviceListService(access, devices, saved);
    const account = new AccountService(auth, sessions, access, list);
    registerIpc({ handle: (channel, listener) => void handlers.set(channel, listener) }, account, list, access, devices);
    const lista = () => handlers.get(DEVICES_CHANNEL)!({} as never);
    const chama = (channel: string, ...args: unknown[]) => handlers.get(channel)!({} as never, ...args);
    const pede = (data: LoginInput) => handlers.get(LOGIN_CHANNEL)!({} as never, data);
    return { auth, sessions, cloud, devices, saved, pede, lista, chama };
}

test('faz o login, salva a sessão e não devolve o token', async () => {
    const { auth, sessions, pede } = monta();

    await expect(pede(input)).resolves.toEqual({ ok: true });
    expect(auth.login).toHaveBeenCalledWith(input);
    expect(sessions.save).toHaveBeenCalledWith(session);
});

test('devolve a mensagem quando o login falha, sem salvar nada', async () => {
    const { auth, sessions, pede } = monta();
    auth.login.mockRejectedValue(new Error('Sem conexão com a TCL'));

    await expect(pede(input)).resolves.toEqual({ ok: false, error: 'Sem conexão com a TCL' });
    expect(sessions.save).not.toHaveBeenCalled();
});

test('recusa e-mail ou senha vazios sem chamar a TCL', async () => {
    const { auth, pede } = monta();

    await expect(pede({ email: '', password: '' })).resolves.toEqual({
        ok: false,
        error: 'Preencha o e-mail e a senha',
    });
    expect(auth.login).not.toHaveBeenCalled();
});

test('busca os aparelhos usando a sessão salva', async () => {
    const { cloud, devices, chama } = monta();

    await expect(chama(DEVICES_SEARCH_CHANNEL)).resolves.toEqual({ ok: true, devices: [device] });
    expect(cloud.connect).toHaveBeenCalledWith(session);
    expect(devices.list).toHaveBeenCalledWith(cloudSession);
});

test('pede login quando não há sessão salva', async () => {
    const { sessions, cloud, chama } = monta();
    sessions.load.mockResolvedValue(null);

    await expect(chama(DEVICES_SEARCH_CHANNEL)).resolves.toEqual({ ok: false, devices: [], error: 'Entre na sua conta de novo', expired: true });
    expect(cloud.connect).not.toHaveBeenCalled();
});

test('devolve a mensagem quando a busca falha', async () => {
    const { devices, chama } = monta();
    devices.list.mockRejectedValue(new Error('Sem conexão com o servidor'));

    await expect(chama(DEVICES_SEARCH_CHANNEL)).resolves.toEqual({ ok: false, devices: [], error: 'Sem conexão com o servidor' });
});

test('responde só se há sessão, sem devolver o token', async () => {
    const { sessions, chama } = monta();

    await expect(chama(SESSION_CHANNEL)).resolves.toBe(true);
    sessions.load.mockResolvedValue(null);
    await expect(chama(SESSION_CHANNEL)).resolves.toBe(false);
});

test('apaga a sessão ao sair', async () => {
    const { sessions, chama } = monta();

    await chama(LOGOUT_CHANNEL);

    expect(sessions.clear).toHaveBeenCalled();
});

test('lê o estado do aparelho pedido', async () => {
    const { devices, chama } = monta();

    await expect(chama(READ_CHANNEL, '1')).resolves.toEqual({ ok: true, state: { power: true } });
    expect(devices.read).toHaveBeenCalledWith(cloudSession, '1');
});

test('devolve a mensagem quando a leitura falha', async () => {
    const { devices, chama } = monta();
    devices.read.mockRejectedValue(new Error('Aparelho incompatível ou sem acesso'));

    await expect(chama(READ_CHANNEL, '1')).resolves.toEqual({ ok: false, error: 'Aparelho incompatível ou sem acesso' });
});

test('envia o comando e devolve o novo estado', async () => {
    const { devices, chama } = monta();

    await expect(chama(SEND_CHANNEL, '1', { power: false })).resolves.toEqual({ ok: true, state: { power: false } });
    expect(devices.send).toHaveBeenCalledWith(cloudSession, '1', { power: false });
});

test('reaproveita o acesso à nuvem entre os pedidos', async () => {
    const { cloud, chama } = monta();

    await chama(READ_CHANNEL, '1');
    await chama(SEND_CHANNEL, '1', { power: true });

    expect(cloud.connect).toHaveBeenCalledTimes(1);
});

test('renova o acesso e tenta mais uma vez quando o guardado falha', async () => {
    const { cloud, devices, chama } = monta();
    await chama(READ_CHANNEL, '1');
    devices.read.mockRejectedValueOnce(new Error('vencido'));

    await expect(chama(READ_CHANNEL, '1')).resolves.toEqual({ ok: true, state: { power: true } });
    expect(cloud.connect).toHaveBeenCalledTimes(2);
});

test('esquece o acesso ao sair, para não usar a conta anterior', async () => {
    const { cloud, chama } = monta();
    await chama(READ_CHANNEL, '1');

    await chama(LOGOUT_CHANNEL);
    await chama(READ_CHANNEL, '1');

    expect(cloud.connect).toHaveBeenCalledTimes(2);
});

test('a lista só tem o que foi adicionado, sem consultar a nuvem', async () => {
    const { devices, lista, chama } = monta();

    await expect(lista()).resolves.toEqual({ ok: true, devices: [] });
    expect(devices.list).not.toHaveBeenCalled();

    await chama(DEVICES_ADD_CHANNEL, device);
    await chama(DEVICES_ADD_CHANNEL, device);

    await expect(lista()).resolves.toEqual({ ok: true, devices: [device] });
});

test('a busca traz da nuvem só os que ainda não estão na lista', async () => {
    const { devices, chama } = monta();
    const other = { id: '2', name: 'Quarto', type: 'Split AC' };
    devices.list.mockResolvedValue([device, other]);
    await chama(DEVICES_ADD_CHANNEL, device);

    await expect(chama(DEVICES_SEARCH_CHANNEL)).resolves.toEqual({ ok: true, devices: [other] });
});

test('sair apaga a lista guardada, mas entrar de novo na mesma conta não', async () => {
    const { saved, pede, chama } = monta();

    await pede(input);
    expect(saved.clear).not.toHaveBeenCalled();

    await chama(LOGOUT_CHANNEL);
    expect(saved.clear).toHaveBeenCalledTimes(1);
});

test('entrar em outra conta apaga a lista guardada', async () => {
    const { auth, saved, pede } = monta();
    auth.login.mockResolvedValue({ user: 'outra', token: 't' });

    await pede(input);

    expect(saved.clear).toHaveBeenCalled();
});

test('avisa que a sessão venceu na leitura e na busca', async () => {
    const { cloud, chama } = monta();
    cloud.connect.mockRejectedValue(new Error('Sua sessão expirou. Entre de novo'));
    const error = 'Sua sessão expirou. Entre de novo';

    await expect(chama(READ_CHANNEL, '1')).resolves.toEqual({ ok: false, error, expired: true });
    await expect(chama(DEVICES_SEARCH_CHANNEL)).resolves.toEqual({ ok: false, devices: [], error, expired: true });
});

test('remove da lista só o aparelho pedido', async () => {
    const { lista, chama } = monta();
    const other = { id: '2', name: 'Quarto', type: 'Split AC' };
    await chama(DEVICES_ADD_CHANNEL, device);
    await chama(DEVICES_ADD_CHANNEL, other);

    await chama(DEVICES_REMOVE_CHANNEL, '1');

    await expect(lista()).resolves.toEqual({ ok: true, devices: [other] });
});
