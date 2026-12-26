// @vitest-environment jsdom
import { TvKey } from '../src/shared/enums/TvKey';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    ['Cima', TvKey.Up],
    ['Baixo', TvKey.Down],
    ['Esquerda', TvKey.Left],
    ['Direita', TvKey.Right],
    ['OK', TvKey.Ok],
    ['Voltar na TV', TvKey.Back],
    ['Início', TvKey.Home],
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
