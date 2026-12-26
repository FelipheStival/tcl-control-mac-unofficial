import log from 'log';
import { LogService } from '../log.service';
/**
 * JSON requests over HTTP.
 *
 * Every method rejects with a message in Portuguese for network, HTTP or format problems,
 * and resolves to null when the server answers 204 (no content).
 */
export class HttpService {
    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(private readonly fetchFn: typeof fetch = fetch) {}

    /**
     * Reads a resource.
     *
     * @param url address of the request
     * @param headers extra headers
     * @returns the parsed JSON answer
     */
    get<T = any>(url: string, headers?: Record<string, string>): Promise<T> {
        return this.request('GET', url, headers);
    }

    /**
     * Sends data to be processed or created.
     *
     * @param url address of the request
     * @param body object sent as JSON
     * @param headers extra headers
     * @returns the parsed JSON answer
     */
    post<T = any>(url: string, body: object, headers?: Record<string, string>): Promise<T> {
        return this.request('POST', url, headers, body);
    }

    /**
     * Replaces a resource.
     *
     * @param url address of the request
     * @param body object sent as JSON
     * @param headers extra headers
     * @returns the parsed JSON answer
     */
    put<T = any>(url: string, body: object, headers?: Record<string, string>): Promise<T> {
        return this.request('PUT', url, headers, body);
    }

    /**
     * Changes part of a resource.
     *
     * @param url address of the request
     * @param body object sent as JSON
     * @param headers extra headers
     * @returns the parsed JSON answer
     */
    patch<T = any>(url: string, body: object, headers?: Record<string, string>): Promise<T> {
        return this.request('PATCH', url, headers, body);
    }

    /**
     * Removes a resource.
     *
     * @param url address of the request
     * @param headers extra headers
     * @returns the parsed JSON answer
     */
    delete<T = any>(url: string, headers?: Record<string, string>): Promise<T> {
        return this.request('DELETE', url, headers);
    }

    /**
     * Does the request shared by all methods.
     *
     * @param method HTTP method
     * @param url address of the request
     * @param headers extra headers
     * @param body object sent as JSON, if the method has one
     * @returns the parsed JSON answer
     */
    private async request<T>(
        method: string,
        url: string,
        headers: Record<string, string> = {},
        body?: object,
    ): Promise<T> {
        const fetchFn = this.fetchFn;
        let response: Response;
        try {
            response = await fetchFn(url, {
                method,
                headers: body ? { 'content-type': 'application/json; charset=UTF-8', ...headers } : headers,
                body: body ? JSON.stringify(body) : undefined,
                signal: AbortSignal.timeout(15_000),
            });
        } catch (error) {
            log.get('http').error(`${method} ${new URL(url).host}: ${LogService.describe(error)}`);
            throw new Error('Sem conexão. Verifique sua internet e tente de novo');
        }

        if (!response.ok) {
            log.get('http').error(`${method} ${new URL(url).host}: HTTP ${response.status}`);
            throw new Error('O serviço está indisponível no momento. Tente de novo em instantes', { cause: response.status });
        }
        if (response.status === 204) {
            return null as T;
        }

        const data = await response.json().catch(() => null);
        if (!data) {
            throw new Error('O serviço está indisponível no momento. Tente de novo em instantes');
        }
        return data as T;
    }
}
