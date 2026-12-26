import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import log from 'log';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { LogService } from '../src/main/services/log.service';

let folder: string;
let stop: () => void;

beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'logs-'));
});
afterEach(() => {
    stop();
    rmSync(folder, { recursive: true, force: true });
});

const start = (dir = folder, maxBytes?: number) => (stop = new LogService(dir, maxBytes).start());
const read = (file = 'app.log') => readFileSync(join(folder, file), 'utf8');

test('grava a data, o nível, o assunto e a mensagem', () => {
    start();
    log.get('tv').notice('search: %d found', 0);

    expect(read()).toMatch(/^\d{4}-\d\d-\d\dT[\d:.]+Z notice tv: search: 0 found\n$/);
});

test('não grava mensagens de depuração', () => {
    start();
    log.debug('detalhe');
    log.info('começou');

    expect(read()).not.toContain('detalhe');
    expect(read()).toContain('começou');
});

test('esconde e-mail, token e chave antes de gravar', () => {
    start();
    log.error('falhou para pessoa@exemplo.com com eyJhbGciOi.eyJzdWIiOiIx.c2lnbmF0dXJl');
    log.error(new Error(`chave ${'a1B2c3D4'.repeat(5)}`).message);

    expect(read()).not.toMatch(/pessoa@|eyJ|a1B2c3D4/);
    expect(read()).toContain('falhou para [oculto] com [oculto]');
});

test('quando o arquivo enche, guarda só o anterior', () => {
    writeFileSync(join(folder, 'app.log'), 'x'.repeat(200));
    start(folder, 100);
    log.error('novo');

    expect(read('app.old.log')).toBe('x'.repeat(200));
    expect(read()).toContain('novo');
    expect(read()).not.toContain('xxx');
});

test('não derruba o app se não conseguir gravar', () => {
    writeFileSync(join(folder, 'arquivo'), '');
    start(join(folder, 'arquivo'));

    expect(() => log.error('algo')).not.toThrow();
});

test('para de gravar depois de parar', () => {
    start();
    log.error('antes');
    stop();
    log.error('depois');

    expect(read()).not.toContain('depois');
});

test('mantém os caminhos de arquivo, com o ~ no lugar da pasta do usuário', () => {
    start();
    log.error(`ENOENT: open '${homedir()}/Library/Application Support/tcl-control-mac/files/session.bin'`);
    log.error('open /var/folders/ab/k3J9xQ2mZp7Lr4Tn8Vw1/T/logs-Ab12Cd/arquivo');
    log.error('at /Applications/TCL.app/node_modules/@kud/androidtv-remote/dist/index.js:5');

    expect(read()).toContain("'~/Library/Application Support/tcl-control-mac/files/session.bin'");
    expect(read()).toContain('/var/folders/ab/k3J9xQ2mZp7Lr4Tn8Vw1/T/logs-Ab12Cd/arquivo');
    expect(read()).toContain('node_modules/@kud/androidtv-remote/dist/index.js:5');
});

test('esconde chave com barras', () => {
    start();
    log.error('chave wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY fim');

    expect(read()).toContain('chave [oculto] fim');
});
