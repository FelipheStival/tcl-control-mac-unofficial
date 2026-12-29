import { BrowserWindow, screen, type Rectangle } from 'electron';
import { join } from 'node:path';

const WIDTH = 340;
const HEIGHT = 574;
const MARGIN = 8;
const GAP = 4;

/** Where the panel goes: centred under the tray icon, inside the screen. */
export function panelPosition(icon: Rectangle, width: number, workArea: Rectangle): { x: number; y: number } {
    const centred = Math.round(icon.x + icon.width / 2 - width / 2);
    const min = workArea.x + MARGIN;
    const max = workArea.x + workArea.width - width - MARGIN;
    return { x: Math.min(Math.max(centred, min), max), y: workArea.y + GAP };
}

/** The frameless window that drops down from the menu bar. */
export class PanelWindow {
    private readonly window: BrowserWindow;
    private closedByBlurAt = 0;

    constructor() {
        this.window = new BrowserWindow({
            width: WIDTH,
            height: HEIGHT,
            show: false,
            frame: false,
            resizable: false,
            movable: false,
            fullscreenable: false,
            skipTaskbar: true,
            alwaysOnTop: true,
            // the blurred, translucent background of macOS menus
            vibrancy: 'menu',
            visualEffectState: 'active',
            backgroundColor: '#00000000',
            webPreferences: {
                preload: join(import.meta.dirname, '../preload/preload.cjs'),
                sandbox: true,
                contextIsolation: true,
                nodeIntegration: false,
            },
        });

        this.window.on('blur', () => {
            this.closedByBlurAt = Date.now();
            this.window.hide();
        });

        const devUrl = process.env.ELECTRON_RENDERER_URL;
        if (devUrl) {
            this.window.loadURL(devUrl);
        } else {
            this.window.loadFile(join(import.meta.dirname, '../renderer/index.html'));
        }
    }

    /** Opens the panel under the icon, or closes it if it is open. */
    toggle(icon: Rectangle): void {
        // clicking the icon first takes the focus away, which already closed the panel
        if (this.window.isVisible() || Date.now() - this.closedByBlurAt < 200) {
            this.window.hide();
            return;
        }
        const [width] = this.window.getSize();
        const { workArea } = screen.getDisplayMatching(icon);
        const { x, y } = panelPosition(icon, width!, workArea);
        this.window.setPosition(x, y, false);
        this.window.show();
    }
}
