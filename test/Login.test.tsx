// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Login } from '../src/renderer/pages/Login';
import type { LoginResult } from '../src/shared/interfaces/LoginResult';

afterEach(cleanup);

function monta(login: (input: unknown) => Promise<LoginResult>) {
    const fake = vi.fn(login);
    window.ac = { login: fake, listDevices: vi.fn(), searchDevices: vi.fn(), addDevice: vi.fn(), removeDevice: vi.fn(), hasSession: vi.fn(), logout: vi.fn(), readDevice: vi.fn(), sendDevice: vi.fn() };
    const onSuccess = vi.fn();
    render(<Login onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: ' pessoa@exemplo.com ' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'abc' } });
    const entra = () => fireEvent.submit(screen.getByRole('button', { name: /Entr/ }).closest('form')!);
    return { login: fake, onSuccess, entra };
}

test('envia o e-mail e a senha e avisa quando dá certo', async () => {
    const { login, onSuccess, entra } = monta(async () => ({ ok: true }));

    entra();

    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(login).toHaveBeenCalledWith({ email: 'pessoa@exemplo.com', password: 'abc' });
});

test('mostra o erro e deixa tentar de novo', async () => {
    const { onSuccess, entra } = monta(async () => ({ ok: false, error: 'Sem conexão com a TCL' }));

    entra();

    expect((await screen.findByRole('alert')).textContent).toBe('Sem conexão com a TCL');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Entr/ }).disabled).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
});

test('trava o botão enquanto entra, sem enviar duas vezes', () => {
    const { login, entra } = monta(() => new Promise(() => {}));

    entra();
    entra();

    const button = screen.getByRole<HTMLButtonElement>('button', { name: /Entr/ });
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe('Entrando…');
    expect(login).toHaveBeenCalledTimes(1);
});

test('mostra uma mensagem se a comunicação com o app falhar', async () => {
    const { entra } = monta(async () => Promise.reject(new Error('ipc')));

    entra();

    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível entrar');
});

test('o olho mostra e esconde a senha, sem enviar o formulário', () => {
    const { login } = monta(async () => ({ ok: true }));
    const password = screen.getByLabelText<HTMLInputElement>('Senha');

    expect(password.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(password.type).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Esconder senha' }));

    expect(password.type).toBe('password');
    expect(login).not.toHaveBeenCalled();
});
