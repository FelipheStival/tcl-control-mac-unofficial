import { SPACING, THEME } from '../shared/constants/theme';

/** Exposes the theme to CSS as --color-primary, --space-small and so on. */
export function applyTheme() {
    for (const [name, color] of Object.entries(THEME)) {
        document.documentElement.style.setProperty(`--color-${name}`, color);
    }
    for (const [name, size] of Object.entries(SPACING)) {
        document.documentElement.style.setProperty(`--space-${name}`, size);
    }
}
