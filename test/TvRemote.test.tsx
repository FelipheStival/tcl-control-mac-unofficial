// @vitest-environment jsdom
import { TvApp } from '../src/shared/enums/TvApp';
import { TvKey } from '../src/shared/enums/TvKey';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { TvRemote } from '../src/renderer/pages/TvRemote';
import type { TvResult } from '../src/shared/interfaces/TvResult';

afterEach(cleanup);

const tv = { id: 'Sala TV', name: 'Sala TV', host: '192.168.0.20' };

function monta(opened: TvResult, confirmed: TvResult = { ok: true }) {
    const api = {
        saved: vi.fn(),
        add: vi.fn(),
        remove: vi.fn(),
        discover: vi.fn(),
        open: vi.fn(async () => opened),
        confirmCode: vi.fn(async () => confirmed),
        sendKey: vi.fn(async () => ({ ok: true })),
        openApp: vi.fn(async () => ({ ok: true })),
        sendText: vi.fn(async (): Promise<TvResult> => ({ ok: true })),
        powered: vi.fn(async (): Promise<boolean | undefined> => undefined),
    };
    window.tv = api;
    const onBack = vi.fn();
    render(<TvRemote tv={tv} onBack={onBack} />);
    return { api, onBack };
}

async function typeCode() {
    fireEvent.change(await screen.findByLabelText('Código da TV'), { target: { value: 'a1b2c3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Parear' }));
}

test.each([
    ['Diminuir volume', TvKey.VolumeDown],
    ['Mudo', TvKey.Mute],
    ['Aumentar volume', TvKey.VolumeUp],
    ['Ligar ou desligar a TV', TvKey.Power],
])('o botão %s envia a tecla', async (name, key) => {
    const { api } = monta({ ok: true });

    fireEvent.click(await screen.findByRole('button', { name }));

    expect(api.open).toHaveBeenCalledWith(tv);
    expect(api.sendKey).toHaveBeenCalledWith(key);
});

test('pede o código e mostra os botões depois de parear', async () => {
    const { api } = monta({ ok: true, needsCode: true });

    await typeCode();

    expect(await screen.findByRole('button', { name: 'Mudo' })).toBeTruthy();
    expect(api.confirmCode).toHaveBeenCalledWith('a1b2c3');
});

test('com o código errado mostra o erro e deixa tentar de novo', async () => {
    const { api } = monta({ ok: true, needsCode: true }, { ok: false, error: 'Código incorreto' });

    await typeCode();
    expect((await screen.findByRole('alert')).textContent).toBe('Código incorreto');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    await vi.waitFor(() => expect(api.open).toHaveBeenCalledTimes(2));
});

test('mostra o erro quando a TV não responde e deixa voltar', async () => {
    const { onBack } = monta({ ok: false, error: 'Não foi possível conectar à TV' });

    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível conectar à TV');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(onBack).toHaveBeenCalled();
});

test('mostra a TV e os dois modos de controle só depois de conectar', async () => {
    monta({ ok: true });
    expect(document.querySelector('.television')).toBeNull();

    const modes = await screen.findByRole('group', { name: 'Modo de controle' });

    expect(within(modes).getAllByRole('button').map((button) => button.textContent)).toEqual(['Mouse', 'Controle']);
    expect(document.querySelector('.television .picture')).toBeTruthy();
    expect(screen.queryByRole('application')).toBeNull();
});

test('o modo Mouse abre o mousepad, com voltar e início', async () => {
    const { api } = monta({ ok: true });
    fireEvent.click(await screen.findByRole('button', { name: 'Mouse' }));
    const dialog = screen.getByRole('dialog', { name: 'Mouse' });

    fireEvent.keyDown(within(dialog).getByRole('application', { name: 'Área de toque' }), { key: 'ArrowUp' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Início' }));

    expect(api.sendKey.mock.calls).toEqual([[TvKey.Up], [TvKey.Home]]);
    expect(within(dialog).queryByRole('button', { name: 'OK' })).toBeNull();
});

test.each([
    ['YouTube', TvApp.YouTube],
    ['Netflix', TvApp.Netflix],
    ['Prime', TvApp.PrimeVideo],
    ['Disney+', TvApp.Disney],
])('o atalho %s abre o app', async (name, app) => {
    const { api } = monta({ ok: true });

    fireEvent.click(await screen.findByRole('button', { name }));

    expect(api.openApp).toHaveBeenCalledWith(app);
});

test('o desenho apaga quando a TV avisa que desligou', async () => {
    const { api } = monta({ ok: true });
    await screen.findByRole('button', { name: 'Mudo' });
    expect(document.querySelector('.television.on')).toBeTruthy();

    api.powered.mockResolvedValue(false);

    await vi.waitFor(() => expect(document.querySelector('.television.off')).toBeTruthy(), { timeout: 3000 });
    expect(document.querySelector('.television .picture')).toBeNull();
});

test.each([
    ['Cima', TvKey.Up],
    ['Baixo', TvKey.Down],
    ['Esquerda', TvKey.Left],
    ['Direita', TvKey.Right],
    ['OK', TvKey.Ok],
    ['Voltar na TV', TvKey.Back],
    ['Início', TvKey.Home],
])('no modal do controle, o botão %s envia a tecla', async (name, key) => {
    const { api } = monta({ ok: true });
    const dialog = await openControl();

    fireEvent.click(within(dialog).getByRole('button', { name }));

    expect(api.sendKey).toHaveBeenCalledWith(key);
});

test.each([
    ['no X', () => fireEvent.click(screen.getByRole('button', { name: 'Fechar controle' }))],
    ['com Esc', () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })],
    ['com um clique fora', () => fireEvent.click(screen.getByRole('dialog'))],
])('o direcional só aparece no modal, que fecha %s', async (_name, close) => {
    monta({ ok: true });
    await screen.findByRole('button', { name: 'Controle' });
    expect(screen.queryByRole('button', { name: 'Cima' })).toBeNull();
    await openControl();

    close();

    expect(screen.queryByRole('dialog')).toBeNull();
});

test('o erro de uma tecla aparece dentro do modal', async () => {
    const { api } = monta({ ok: true });
    const dialog = await openControl();
    api.sendKey.mockResolvedValue({ ok: false, error: 'Conecte-se à TV primeiro' } as never);

    fireEvent.click(within(dialog).getByRole('button', { name: 'OK' }));

    expect((await within(dialog).findByRole('alert')).textContent).toBe('Conecte-se à TV primeiro');
});

test('cada app aparece com o logo da sua marca', async () => {
    monta({ ok: true });

    for (const [app, name] of ['YouTube', 'Netflix', 'Prime', 'Disney+'].entries()) {
        const button = await screen.findByRole('button', { name });
        expect(button.querySelector(`.brand.brand-${app} path`)!.getAttribute('d')).toBeTruthy();
    }
});

async function openControl() {
    fireEvent.click(await screen.findByRole('button', { name: 'Controle' }));
    return screen.getByRole('dialog', { name: 'Controle' });
}
