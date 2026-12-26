import { createHash, randomBytes } from 'node:crypto';
import { FAN_NAMES, GEAR_NAMES, MAX_TEMPERATURE, MIN_TEMPERATURE } from '../../../shared/constants/ac';
import { TCL_HEADERS } from '../../../shared/constants/tcl';
import type { AcChanges } from '../../../shared/interfaces/AcChanges';
import type { AcState } from '../../../shared/interfaces/AcState';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import type { Device } from '../../../shared/interfaces/Device';
import { AwsService } from '../aws/aws.service';
import { HttpService } from '../http/http.service';

/**
 * Devices registered in the TCL Home account.
 */
export class DeviceService {
    private readonly http: HttpService;
    private readonly aws: Pick<AwsService, 'getCredentials' | 'sign'>;

    /**
     * @param fetchFn function used for requests; tests pass a fake one
     * @param aws temporary key and request signing
     */
    constructor(
        fetchFn: typeof fetch = fetch,
        aws: Pick<AwsService, 'getCredentials' | 'sign'> = new AwsService(fetchFn),
    ) {
        this.http = new HttpService(fetchFn);
        this.aws = aws;
    }

    /**
     * Lists the air conditioners of the account. TVs and other products are left out.
     *
     * @param cloud access returned by CloudService
     * @returns the air conditioners, possibly none
     * @throws Error if TCL cannot be reached or refuses the request
     */
    async list(cloud: CloudSession): Promise<Device[]> {
        const answer = await this.http.post(`${cloud.deviceUrl}/v3/user/get_things`, {}, {
            ...TCL_HEADERS,
            ...this.signedHeaders(cloud.saasToken),
        });
        if (!Array.isArray(answer.data)) {
            throw new Error('A TCL respondeu algo inesperado');
        }

        return answer.data.filter((item: any) => this.isAirConditioner(item)).map((item: any) => this.toDevice(item));
    }

    /**
     * Reads the current state of an air conditioner.
     *
     * @param cloud access returned by CloudService
     * @param deviceId id of the device
     * @returns the state; fields the device does not report are left undefined
     * @throws Error if the cloud cannot be reached or denies access
     */
    async read(cloud: CloudSession, deviceId: string): Promise<AcState> {
        return this.toState(await this.readProperties(cloud, deviceId));
    }

    /**
     * Asks the air conditioner to change. Only properties the device reports are sent.
     *
     * @param cloud access returned by CloudService
     * @param deviceId id of the device
     * @param changes power, temperature and/or mode
     * @throws Error if the temperature is invalid or the cloud refuses
     */
    async send(cloud: CloudSession, deviceId: string, changes: AcChanges): Promise<void> {
        const { power, temperature, mode } = changes;
        if (
            temperature !== undefined &&
            (!Number.isInteger(temperature) || temperature < MIN_TEMPERATURE || temperature > MAX_TEMPERATURE)
        ) {
            throw new Error(`A temperatura deve ficar entre ${MIN_TEMPERATURE} e ${MAX_TEMPERATURE} graus`);
        }

        const current = await this.readProperties(cloud, deviceId);
        const wanted: Record<string, number | undefined> = {
            powerSwitch: power === undefined ? undefined : Number(power),
            targetTemperature: temperature,
            workMode: mode,
        };
        if (mode !== undefined) {
            // like the official app, a new mode drops turbo and eco; drying uses low fan
            Object.assign(wanted, { turbo: 0, ECO: 0, windSpeed: mode === 2 ? 2 : 0 });
        }
        const desired = Object.fromEntries(
            Object.entries(wanted).filter(([name, value]) => value !== undefined && name in current),
        );

        const topic = encodeURIComponent(`$aws/things/${deviceId}/shadow/update`);
        await this.iot(cloud, `/topics/${topic}`, 'qos=1', {
            state: { desired },
            clientToken: `mobile_${Math.floor(Date.now() / 1000)}`,
        });
    }

    /**
     * @param cloud access returned by CloudService
     * @param deviceId id of the device
     * @returns TCL's own properties; what was asked and not yet applied wins over what was reported
     */
    private async readProperties(cloud: CloudSession, deviceId: string): Promise<Record<string, number>> {
        const answer = await this.iot(cloud, `/things/${encodeURIComponent(deviceId)}/shadow`, '');
        return { ...answer.state?.reported, ...answer.state?.delta };
    }

    /**
     * Sends a signed request to AWS IoT.
     *
     * @param cloud access returned by CloudService
     * @param path path already encoded
     * @param query query string, possibly empty
     * @param body when present the request is a POST, otherwise a GET
     * @returns the parsed answer
     */
    private async iot(cloud: CloudSession, path: string, query: string, body?: object): Promise<any> {
        const credentials = await this.aws.getCredentials(cloud);
        const host = `data-ats.iot.${cloud.region}.amazonaws.com`;
        const amzDate = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
        const headers = {
            'x-amz-date': amzDate,
            'x-amz-security-token': credentials.sessionToken,
            Authorization: this.aws.sign({
                method: body ? 'POST' : 'GET',
                host,
                path,
                query,
                // must be exactly the text HttpService sends
                body: body ? JSON.stringify(body) : '',
                region: cloud.region,
                service: 'iotdata',
                credentials,
                amzDate,
            }),
        };
        const url = `https://${host}${path}${query ? `?${query}` : ''}`;

        try {
            return body ? await this.http.post(url, body, headers) : await this.http.get(url, headers);
        } catch (error) {
            if (error instanceof Error && error.message.endsWith('HTTP 403')) {
                throw new Error('Aparelho incompatível ou sem acesso');
            }
            throw error;
        }
    }

    /**
     * @param p TCL's properties
     * @returns the state in the app's own format
     */
    private toState(p: Record<string, number>): AcState {
        return {
            power: p.powerSwitch === undefined ? undefined : p.powerSwitch === 1,
            temperature: p.targetTemperature,
            roomTemperature: p.currentTemperature,
            mode: p.workMode,
            fan: this.fanName(p),
        };
    }

    /**
     * @param p TCL's properties
     * @returns the fan speed as shown to the user, if the device has one
     */
    private fanName(p: Record<string, number>): string | undefined {
        if (p.windSpeed7Gear !== undefined) return GEAR_NAMES[p.windSpeed7Gear];
        switch (p.windSpeed) {
            case 0:
                return FAN_NAMES[0];
            case 2:
                return FAN_NAMES[p.silenceSwitch === 1 ? 1 : 2];
            case 3:
            case 4:
            case 5:
                return FAN_NAMES[p.windSpeed];
            case 6:
                return FAN_NAMES[p.turbo === 1 ? 7 : 6];
            default:
                return undefined;
        }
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
