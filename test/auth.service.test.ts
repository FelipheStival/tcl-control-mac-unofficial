import { expect, test, vi } from 'vitest';
import { AuthService } from '../src/main/services/tcl/auth.service';

const input = { email: 'pessoa@exemplo.com', password: 'abc' };

function responde(body: unknown, status = 200) {
    return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
}

test('devolve a sessão quando a TCL aceita o login', async () => {
    const fetchFalso = responde({ status: 1, token: 'tok-123', user: { username: 'u-1' } });

    await expect(new AuthService(fetchFalso).login(input)).resolves.toEqual({ user: 'u-1', token: 'tok-123' });
});

test('envia o e-mail e o MD5 da senha, nunca a senha', async () => {
    const fetchFalso = responde({ status: 1, token: 'tok-123', user: { username: 'u-1' } });

    await new AuthService(fetchFalso).login(input);

    const [url, options] = fetchFalso.mock.calls[0]!;
    const body = JSON.parse(String(options?.body));
    expect(url).toBe('https://pa.account.tcl.com/account/login?clientId=54148614');
    expect(options?.method).toBe('POST');
    expect(body.username).toBe('pessoa@exemplo.com');
    expect(body.password).toBe('900150983cd24fb0d6963f7d28e17f72');
});

test('informa quando a TCL recusa o login', async () => {
    const fetchFalso = responde({ status: -1, msg: 'senha incorreta' });

    await expect(new AuthService(fetchFalso).login(input)).rejects.toThrow('Credenciais inválidas. Confira o e-mail e a senha');
});

test('não aceita uma resposta sem token', async () => {
    const fetchFalso = responde({ status: 1, user: { username: 'u-1' } });

    await expect(new AuthService(fetchFalso).login(input)).rejects.toThrow('Não foi possível entrar agora. Tente de novo em instantes');
});

test('informa o código quando o servidor responde com erro', async () => {
    const fetchFalso = responde({}, 500);

    await expect(new AuthService(fetchFalso).login(input)).rejects.toThrow('O serviço está indisponível no momento. Tente de novo em instantes');
});

test('informa quando não há rede', async () => {
    const fetchFalso = vi.fn<typeof fetch>(async () => {
        throw new TypeError('fetch failed');
    });

    await expect(new AuthService(fetchFalso).login(input)).rejects.toThrow('Sem conexão. Verifique sua internet e tente de novo');
});

test.each(['<html>em manutenção</html>', '', 'null'])('informa quando a resposta não é o JSON esperado: %j', async (body) => {
    const fetchFalso = vi.fn<typeof fetch>(async () => new Response(body));

    await expect(new AuthService(fetchFalso).login(input)).rejects.toThrow('Não foi possível entrar agora. Tente de novo em instantes');
});
