import { app, Menu, nativeImage, shell, Tray } from 'electron';
import { join } from 'node:path';
import type { PanelWindow } from '../window/window';

/**
 * Creates the menu bar icon: left click opens the panel, right click shows the menu.
 */
export function createTray(panel: PanelWindow, logFolder: string): Tray {
    // the "Template" suffix lets macOS recolour the icon for light and dark menu bars
    const icon = nativeImage.createFromPath(join(app.getAppPath(), 'assets/trayTemplate.png'));
    const tray = new Tray(icon);
    tray.setToolTip('Controle do ar TCL');

    const menu = Menu.buildFromTemplate([
        { label: 'Abrir logs', click: () => shell.openPath(logFolder) },
        { label: 'Sair', click: () => app.quit() },
    ]);
    tray.on('click', () => panel.toggle(tray.getBounds()));
    tray.on('right-click', () => tray.popUpContextMenu(menu));

    return tray;
}
