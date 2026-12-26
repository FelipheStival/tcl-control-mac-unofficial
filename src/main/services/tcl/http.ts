/**
 * POSTs JSON to TCL and returns the parsed answer.
 *
 * @throws Error with a message in Portuguese for network, HTTP or format problems
 */
export async function postJson(
    fetchFn: typeof fetch,
    url: string,
    body: object,
    headers: Record<string, string> = {},
): Promise<any> {
    let response: Response;
    try {
        response = await fetchFn(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json; charset=UTF-8', 'user-agent': 'Android', ...headers },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(15_000),
        });
    } catch {
        throw new Error('Sem conexão com a TCL');
    }

    if (!response.ok) {
        throw new Error(`Erro da TCL: HTTP ${response.status}`);
    }

    const data = await response.json().catch(() => null);
    if (!data) {
        throw new Error('A TCL respondeu algo inesperado');
    }
    return data;
}
