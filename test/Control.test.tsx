// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Control } from '../src/renderer/pages/Control';
import type { AcStateResult } from '../src/shared/interfaces/AcStateResult';

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const fanButton = (name: string) =>
    within(screen.getByRole('group', { name: 'Ventilação' })).getByRole('button', { name });

function monta(result: AcStateResult, sent: AcStateResult = result) {
    const sendDevice = vi.fn(async () => sent);
    const readDevice = vi.fn(async () => result);
    window.ac = { login: vi.fn(), listDevices: vi.fn(), searchDevices: vi.fn(), addDevice: vi.fn(), removeDevice: vi.fn(), hasSession: vi.fn(), logout: vi.fn(), readDevice, sendDevice };
    const onBack = vi.fn();
    render(<Control device={{ id: '1', name: 'Sala', type: 'Split AC' }} onBack={onBack} />);
    return { readDevice, sendDevice, onBack };
}

test('mostra o estado atual do aparelho', async () => {
    const { readDevice } = monta({
        ok: true,
        state: { power: true, temperature: 23, roomTemperature: 27, mode: 1, fan: 0 },
    });
    expect(screen.getByRole('status', { name: 'Lendo o aparelho' })).toBeTruthy();

    expect(await screen.findByText('23°')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Desligar' })).toBeTruthy();
    expect(screen.getByText('Ambiente 27°')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Frio' }).getAttribute('aria-pressed')).toBe('true');
    expect(fanButton('Auto').getAttribute('aria-pressed')).toBe('true');
    expect(readDevice).toHaveBeenCalledWith('1');
});

test('mostra o erro e deixa voltar, sem botão de atualizar', async () => {
    const { readDevice, onBack } = monta({ ok: false, error: 'Sem conexão com o servidor' });
    expect((await screen.findByRole('alert')).textContent).toBe('Sem conexão com o servidor');

    expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull();
    expect(readDevice).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(onBack).toHaveBeenCalled();
});

const on: AcStateResult = { ok: true, state: { power: true, temperature: 23, mode: 1, fan: 0 } };

test.each([
    ['Desligar', { power: false }],
    ['Aumentar temperatura', { temperature: 24 }],
    ['Diminuir temperatura', { temperature: 22 }],
    ['Quente', { mode: 4 }],
])('o botão %s envia o comando', async (name, changes) => {
    const { sendDevice } = monta(on);

    fireEvent.click(await screen.findByRole('button', { name }));

    await vi.waitFor(() => expect(sendDevice).toHaveBeenCalledWith('1', changes));
});

test('muda a ventilação', async () => {
    const { sendDevice } = monta(on);

    await screen.findByText('23°');

    fireEvent.click(fanButton('Turbo'));

    await vi.waitFor(() => expect(sendDevice).toHaveBeenCalledWith('1', { fan: 7 }));
});

test('mostra o novo estado depois do comando', async () => {
    monta(on, { ok: true, state: { ...on.state, temperature: 24 } });

    fireEvent.click(await screen.findByRole('button', { name: 'Aumentar temperatura' }));

    expect(await screen.findByText('24°')).toBeTruthy();
});

test('mantém o estado na tela quando o comando falha', async () => {
    monta(on, { ok: false, error: 'Sem conexão com o servidor' });

    fireEvent.click(await screen.findByRole('button', { name: 'Desligar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Sem conexão com o servidor');
    expect(screen.getByText('23°')).toBeTruthy();
});

test('não passa dos limites de temperatura', async () => {
    monta({ ok: true, state: { power: true, temperature: 31 } });

    const up = await screen.findByRole<HTMLButtonElement>('button', { name: 'Aumentar temperatura' });

    expect(up.disabled).toBe(true);
});

function panel(visibility: 'visible' | 'hidden') {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
}

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test('lê de novo quando o painel reaparece', async () => {
    const { readDevice } = monta(on);
    await screen.findByText('23°');

    panel('hidden');
    expect(readDevice).toHaveBeenCalledTimes(1);
    panel('visible');

    await vi.waitFor(() => expect(readDevice).toHaveBeenCalledTimes(2));
});

test('relê a cada 60 segundos só com o painel visível', async () => {
    vi.useFakeTimers();
    panel('visible');
    const { readDevice } = monta(on);
    await advance(0);

    await advance(60_000);
    expect(readDevice).toHaveBeenCalledTimes(2);

    panel('hidden');
    await advance(180_000);
    expect(readDevice).toHaveBeenCalledTimes(2);
});

test('a leitura automática não trava os botões', async () => {
    const { readDevice } = monta(on);
    await screen.findByText('23°');
    readDevice.mockReturnValue(new Promise(() => {}));

    panel('visible');

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Desligar' }).matches(':disabled')).toBe(false);
    expect(screen.queryByRole('status')).toBeNull();
});

test('uma leitura antiga não desfaz o comando enviado depois dela', async () => {
    const { readDevice, sendDevice } = monta(on, { ok: true, state: { ...on.state, temperature: 24 } });
    await screen.findByText('23°');
    let answer!: (result: AcStateResult) => void;
    readDevice.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    panel('visible');

    fireEvent.click(screen.getByRole('button', { name: 'Aumentar temperatura' }));
    await vi.waitFor(() => expect(sendDevice).toHaveBeenCalled(), { timeout: 2000 });
    await act(async () => answer(on));

    expect(screen.getByText('24°')).toBeTruthy();
});

test('mostra as sete velocidades dos aparelhos que as têm', async () => {
    monta({ ok: true, state: { power: true, temperature: 23, fan: 3, sevenGears: true } });
    await screen.findByText('23°');

    const names = within(screen.getByRole('group', { name: 'Ventilação' }))
        .getAllByRole('button')
        .map((button) => button.textContent);

    expect(names).toEqual(['Auto', '1', '2', '3', '4', '5', '6', 'Turbo']);
    expect(fanButton('3').getAttribute('aria-pressed')).toBe('true');
});

async function open(sent?: AcStateResult) {
    vi.useFakeTimers();
    const fakes = monta(on, sent);
    await advance(0);
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    return { ...fakes, press };
}

test('vários toques no + enviam um só comando, depois que param', async () => {
    const { sendDevice, press } = await open({ ok: true, state: { ...on.state, temperature: 26 } });

    for (let i = 0; i < 3; i++) {
        press('Aumentar temperatura');
        await advance(500);
    }
    expect(screen.getByText('26°')).toBeTruthy();
    expect(sendDevice).not.toHaveBeenCalled();
    await advance(300);

    expect(sendDevice.mock.calls).toEqual([['1', { temperature: 26 }]]);
    expect(screen.getByText('26°')).toBeTruthy();
});

test('voltar ao valor de antes não envia nada', async () => {
    const { sendDevice, press } = await open();

    press('Aumentar temperatura');
    press('Diminuir temperatura');
    await advance(2000);

    expect(sendDevice).not.toHaveBeenCalled();
});

test('se o envio falha, volta a mostrar a temperatura do aparelho', async () => {
    const { press } = await open({ ok: false, error: 'Sem conexão com o servidor' });

    press('Aumentar temperatura');
    await advance(800);

    expect(screen.getByText('23°')).toBeTruthy();
});

test('sair da tela antes do prazo envia o que foi escolhido', async () => {
    const { sendDevice, press } = await open();

    press('Aumentar temperatura');
    cleanup();

    expect(sendDevice.mock.calls).toEqual([['1', { temperature: 24 }]]);
});

test('não envia enquanto o anel está sendo arrastado', async () => {
    const { sendDevice, press } = await open();
    const dial = screen.getByRole('slider', { name: 'Temperatura' });
    dial.setPointerCapture = () => {};
    dial.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 200 }) as DOMRect;
    // jsdom has no PointerEvent; this is the top of the ring, 24 degrees
    const pointer = (type: string) => fireEvent(dial, new MouseEvent(type, { bubbles: true, clientX: 100, clientY: 20 }));

    press('Aumentar temperatura');
    pointer('pointerdown');
    await advance(3000);
    expect(sendDevice).not.toHaveBeenCalled();
    pointer('pointerup');
    await advance(800);

    expect(sendDevice.mock.calls).toEqual([['1', { temperature: 24 }]]);
});

test('mostra o nome do aparelho no topo', () => {
    monta(on);

    expect(screen.getByRole('heading', { name: 'Sala' })).toBeTruthy();
});

test('sem conexão, mostra o aviso central e tenta ler de novo quando pedido', async () => {
    const { readDevice } = monta({ ok: false, error: 'Sem conexão com o servidor' });
    readDevice.mockResolvedValueOnce({ ok: false, error: 'Sem conexão com o servidor' });

    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    await vi.waitFor(() => expect(readDevice).toHaveBeenCalledTimes(2));
});
