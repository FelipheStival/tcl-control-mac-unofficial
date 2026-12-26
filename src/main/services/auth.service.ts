// Protocolo não oficial, baseado em github.com/nemesa/ha-tcl-home-unofficial-integration
import { createHash } from 'node:crypto';
import type { LoginInput } from '../../shared/interfaces/LoginInput';
import type { Session } from '../../shared/interfaces/Session';

const LOGIN_URL = 'https://pa.account.tcl.com/account/login?clientId=54148614';

export async function login(input: LoginInput, fetchFn: typeof fetch = fetch): Promise<Session> {
    let response: Response;
    try {
        response = await fetchFn(LOGIN_URL, {
            method: 'POST',
            headers: {
                'content-type': 'application/json; charset=UTF-8',
                'user-agent': 'Android',
                th_platform: 'android',
                th_version: '4.8.1',
                // o erro de grafia faz parte do protocolo
                th_appbulid: '830',
            },
            body: JSON.stringify({
                equipment: 2,
                password: createHash('md5').update(input.password).digest('hex'),
                osType: 1,
                username: input.email,
                clientVersion: '4.8.1',
                osVersion: '6.0',
                deviceModel: 'AndroidAndroid SDK built for x86',
                captchaRule: 2,
                channel: 'app',
            }),
            signal: AbortSignal.timeout(15_000),
        });
    } catch {
        throw new Error('Sem conexão com a TCL');
    }

    if (!response.ok) {
        throw new Error(`Erro da TCL: HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 1) {
        throw new Error(`Login recusado (status ${data.status}) ${data.msg ?? data.message ?? ''}`.trim());
    }
    if (!data.token || !data.user?.username) {
        throw new Error('A TCL não devolveu a sessão');
    }

    return { user: data.user.username, token: data.token };
}
