import type { IpcMain } from 'electron';
import { expect, test, vi } from 'vitest';
import { registerIpc } from '../src/main/ipc/ipc';
import { LOGIN_CHANNEL } from '../src/shared/constants/ipc';
import type { LoginInput } from '../src/shared/interfaces/LoginInput';

const input = { email: 'pessoa@exemplo.com', password: 'abc' };
const session = { user: 'u-1', token: 'tok-secreto' };

function monta() {
    const handlers = new Map<string, Parameters<IpcMain['handle']>[1]>();
    const auth = { login: vi.fn(async () => session) };
    const sessions = { save: vi.fn(async () => {}) };
    registerIpc({ handle: (channel, listener) => void handlers.set(channel, listener) }, auth, sessions);
    const pede = (data: LoginInput) => handlers.get(LOGIN_CHANNEL)!({} as never, data);
    return { auth, sessions, pede };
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
