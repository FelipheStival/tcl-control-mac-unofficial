import { createHash, randomBytes } from 'node:crypto';
import { TCL_HEADERS } from '../../../shared/constants/tcl';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import type { Device } from '../../../shared/interfaces/Device';
import { HttpService } from '../http/http.service';

/**
 * Devices registered in the TCL Home account.
 */
export class DeviceService {
    private readonly http: HttpService;

    /**
     * @param fetchFn function used for requests; tests pass a fake one
     */
    constructor(fetchFn: typeof fetch = fetch) {
        this.http = new HttpService(fetchFn);
    }

    /**
     * Lists the air conditioners of the account. TVs and other products are left out.
     *
     * @param cloud access returned by CloudService
     * @returns the air conditioners, possibly none
     * @throws Error if TCL cannot be reached or refuses the request
     */
    async list(cloud: CloudSession): Promise<Device[]> {
        const answer = await this.http.postJson(`${cloud.deviceUrl}/v3/user/get_things`, {}, {
            ...TCL_HEADERS,
            ...this.signedHeaders(cloud.saasToken),
        });
        if (!Array.isArray(answer.data)) {
            throw new Error('A TCL respondeu algo inesperado');
        }

        return answer.data.filter((item: any) => this.isAirConditioner(item)).map((item: any) => this.toDevice(item));
    }

    /**
     * Headers TCL requires: the signature is MD5(timestamp + nonce + token).
     *
     * @param token SaaS token of the account
     * @returns the request headers
     */
    private signedHeaders(token: string): Record<string, string> {
        const timestamp = String(Date.now());
        const nonce = randomBytes(8).toString('hex');
        const sign = createHash('md5').update(`${timestamp}${nonce}${token}`).digest('hex');

        return {
            platform: 'android',
            appversion: '5.4.1',
            thomeversion: '4.8.1',
            accesstoken: token,
            'accept-language': 'en',
            timestamp,
            nonce,
            sign,
        };
    }

    /**
     * @param item one entry of the get_things answer
     * @returns whether the entry is an air conditioner
     */
    private isAirConditioner(item: any): boolean {
        const type: string = item.device_name ?? item.deviceName ?? '';
        // dehumidifiers and purifiers may come with the AC category
        if (/^(dehumidifier|breeva)/i.test(type)) return false;
        return type.includes(' AC') || type.startsWith('Duct') || /^ac$/i.test(item.category ?? '');
    }

    /**
     * @param item one entry of the get_things answer
     * @returns the device in the app's own format
     */
    private toDevice(item: any): Device {
        const type: string = item.device_name ?? item.deviceName ?? 'Ar-condicionado';
        return {
            id: item.device_id ?? item.deviceId,
            name: item.nick_name || item.nickName || type,
            type,
        };
    }
}
