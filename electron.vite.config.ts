import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import { resolve } from 'node:path';

export default defineConfig({
    main: {
        build: {
            rollupOptions: { input: resolve(__dirname, 'src/main/main.ts') },
        },
    },
    preload: {
        build: {
            rollupOptions: {
                input: resolve(__dirname, 'src/preload/preload.ts'),
                // a sandboxed preload has to be CommonJS
                output: { format: 'cjs', entryFileNames: '[name].cjs' },
            },
        },
    },
    renderer: {
        root: resolve(__dirname, 'src/renderer'),
        build: {
            rollupOptions: { input: resolve(__dirname, 'src/renderer/index.html') },
        },
        plugins: [react()],
    },
});
