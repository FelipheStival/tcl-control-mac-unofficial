import { beforeEach, expect, test, vi } from 'vitest';
import { panelPosition, PanelWindow } from '../src/main/window/window';

const fake = vi.hoisted(() => {
    const state = { visible: false, listeners: {} as Record<string, () => void> };
    class BrowserWindow {
        on(event: string, listener: () => void) {
            state.listeners[event] = listener;
        }
        isVisible = () => state.visible;
        show = () => void (state.visible = true);
        hide = () => void (state.visible = false);
        setPosition = vi.fn();
        getSize = () => [320, 420];
        loadFile = vi.fn();
        loadURL = vi.fn();
    }
    return { state, BrowserWindow };
});
vi.mock('electron', () => ({
    BrowserWindow: fake.BrowserWindow,
    screen: { getDisplayMatching: () => ({ workArea: { x: 0, y: 25, width: 1440, height: 875 } }) },
}));

const icon = { x: 1000, y: 0, width: 24, height: 24 };
const workArea = { x: 0, y: 25, width: 1440, height: 875 };

beforeEach(() => {
    fake.state.visible = false;
    vi.useRealTimers();
});

test('centraliza o painel embaixo do ícone', () => {
    expect(panelPosition(icon, 320, workArea)).toEqual({ x: 852, y: 29 });
});

test('não deixa o painel sair pela lateral da tela', () => {
    expect(panelPosition({ ...icon, x: 1420 }, 320, workArea).x).toBe(1112);
    expect(panelPosition({ ...icon, x: 0 }, 320, workArea).x).toBe(8);
});

test('o clique no ícone abre e depois fecha', () => {
    const panel = new PanelWindow();

    panel.toggle(icon);
    expect(fake.state.visible).toBe(true);
    panel.toggle(icon);
    expect(fake.state.visible).toBe(false);
});

test('não reabre quando o próprio clique no ícone já tirou o foco e fechou', () => {
    vi.useFakeTimers();
    const panel = new PanelWindow();
    panel.toggle(icon);

    fake.state.listeners.blur!();
    panel.toggle(icon);
    expect(fake.state.visible).toBe(false);

    vi.advanceTimersByTime(300);
    panel.toggle(icon);
    expect(fake.state.visible).toBe(true);
});
