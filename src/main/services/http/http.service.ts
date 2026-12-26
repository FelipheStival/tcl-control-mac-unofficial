/**
 * JSON requests over HTTP.
 */
export class HttpService {
    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(private readonly fetchFn: typeof fetch = fetch) {}

    /**
     * POSTs JSON and returns the parsed answer.
     *
     * @param url address of the request
     * @param body object sent as JSON
     * @param headers extra headers
     * @returns the parsed JSON answer
     * @throws Error with a message in Portuguese for network, HTTP or format problems
     */
    async postJson(url: string, body: object, headers: Record<string, string> = {}): Promise<any> {
        const fetchFn = this.fetchFn;
        let response: Response;
        try {
            response = await fetchFn(url, {
                method: 'POST',
                headers: { 'content-type': 'application/json; charset=UTF-8', ...headers },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(15_000),
            });
        } catch {
            throw new Error('Sem conexão com o servidor');
        }

        if (!response.ok) {
            throw new Error(`Erro do servidor: HTTP ${response.status}`);
        }

        const data = await response.json().catch(() => null);
        if (!data) {
            throw new Error('O servidor respondeu algo inesperado');
        }
        return data;
    }
}
