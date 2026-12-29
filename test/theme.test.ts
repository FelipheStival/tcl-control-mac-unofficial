// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { applyTheme } from '../src/renderer/applyTheme';
import { SPACING, THEME } from '../src/shared/constants/theme';

test('leva cada cor do tema para uma variável CSS', () => {
    applyTheme();

    for (const [name, color] of Object.entries(THEME)) {
        expect(document.documentElement.style.getPropertyValue(`--color-${name}`)).toBe(color);
    }
});

test('leva cada espaçamento do tema para uma variável CSS', () => {
    applyTheme();

    for (const [name, size] of Object.entries(SPACING)) {
        expect(document.documentElement.style.getPropertyValue(`--space-${name}`)).toBe(size);
    }
});
