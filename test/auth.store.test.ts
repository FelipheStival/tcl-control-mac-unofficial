import { beforeEach, expect, test } from 'vitest';
import { useAuthStore } from '../src/renderer/stores/auth.store';

beforeEach(() => {
    useAuthStore.setState(useAuthStore.getInitialState());
});

test('começa desconectado', () => {
    expect(useAuthStore.getState().connected).toBe(false);
});

test('passa a conectado', () => {
    useAuthStore.getState().setConnected(true);

    expect(useAuthStore.getState().connected).toBe(true);
});
