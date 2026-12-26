import { THEME } from '../shared/constants/theme';

/** Exposes the theme colours to CSS as --color-primary, --color-secondary and so on. */
export function applyTheme() {
    for (const [name, color] of Object.entries(THEME)) {
        document.documentElement.style.setProperty(`--color-${name}`, color);
    }
}
