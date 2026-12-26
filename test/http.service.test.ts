import { expect, test, vi } from 'vitest';
import { HttpService } from '../src/main/services/http/http.service';

const url = 'https://api.exemplo/itens';

function responde(body: string | null, status = 200) {
    return vi.fn<typeof fetch>(async () => new Response(body, { status }));
}

test.each(['get', 'delete'] as const)('%s envia sem corpo', async (method) => {
    const fake = responde('{"ok":true}');

    await expect(new HttpService(fake)[method](url, { x: '1' })).resolves.toEqual({ ok: true });

    const options = fake.mock.calls[0]![1]!;
    expect(options.method).toBe(method.toUpperCase());
    expect(options.body).toBeUndefined();
    expect(options.headers).toEqual({ x: '1' });
});

test.each(['post', 'put', 'patch'] as const)('%s envia o corpo em JSON', async (method) => {
    const fake = responde('{"ok":true}');

    await new HttpService(fake)[method](url, { a: 1 }, { x: '1' });

    const options = fake.mock.calls[0]![1]!;
    expect(options.method).toBe(method.toUpperCase());
    expect(options.body).toBe('{"a":1}');
    expect(options.headers).toEqual({ 'content-type': 'application/json; charset=UTF-8', x: '1' });
});

test('devolve null quando o servidor responde sem conteúdo (204)', async () => {
    await expect(new HttpService(responde(null, 204)).delete(url)).resolves.toBeNull();
});
