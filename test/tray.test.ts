import { expect, test, vi } from 'vitest';

const openPath = vi.fn();
let menu: { label: string; click: () => void }[];

vi.mock('electron', () => ({
    app: { getAppPath: () => '/app', quit: vi.fn() },
    shell: { openPath },
    nativeImage: { createFromPath: () => ({}) },
    Menu: { buildFromTemplate: (items: typeof menu) => (menu = items) },
    Tray: class {
        setToolTip() {}
        on() {}
    },
}));

test('o menu do ícone abre a pasta dos logs', async () => {
    const { createTray } = await import('../src/main/tray/tray');
    createTray({} as any, '/logs');
    menu.find(({ label }) => label === 'Abrir logs')!.click();

    expect(openPath).toHaveBeenCalledWith('/logs');
});
