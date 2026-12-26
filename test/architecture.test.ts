import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const files = (dir: string) =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.tsx?$/.test(file))
        .map((file) => join(dir, file));

test('shared não depende do main, do renderer nem do React', () => {
    const forbidden = /from '(\.\.\/)+(main|renderer|preload)\/|from '(react|electron)'/;

    expect(files('src/shared').filter((file) => forbidden.test(readFileSync(file, 'utf8')))).toEqual([]);
});
