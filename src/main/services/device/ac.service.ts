import { createHash, randomBytes } from 'node:crypto';
import { FAN_NAMES, MAX_TEMPERATURE, MIN_TEMPERATURE, MODE_NAMES } from '../../../shared/constants/ac';
import { TCL_HEADERS } from '../../../shared/constants/tcl';
import { AcMode } from '../../../shared/enums/AcMode';
import { FanLevel } from '../../../shared/enums/FanLevel';
import { TclWindSpeed } from '../../../shared/enums/TclWindSpeed';
import type { AcChanges } from '../../../shared/interfaces/AcChanges';
import type { AcState } from '../../../shared/interfaces/AcState';
import type { AwsCredentials } from '../../../shared/interfaces/AwsCredentials';
import type { CloudSession } from '../../../shared/interfaces/CloudSession';
import type { Device } from '../../../shared/interfaces/Device';
import { AwsService } from '../aws/aws.service';
import { HttpService } from '../http/http.service';

/** Muting and turbo share a speed with a neighbour; a separate switch tells them apart. */
const WIND_SPEEDS: Record<FanLevel, TclWindSpeed> = {
    [FanLevel.Auto]: TclWindSpeed.Auto,
    [FanLevel.Mute]: TclWindSpeed.Low,
    [FanLevel.Low]: TclWindSpeed.Low,
    [FanLevel.MidLow]: TclWindSpeed.MidLow,
    [FanLevel.Medium]: TclWindSpeed.Medium,
    [FanLevel.MidHigh]: TclWindSpeed.MidHigh,
    [FanLevel.High]: TclWindSpeed.High,
    [FanLevel.Turbo]: TclWindSpeed.High,
};

/**
 * Devices registered in the TCL Home account.
 */
export class AcService {
    private readonly http: HttpService;
    // one temporary key per cloud access; forgotten together with it
    private readonly keys = new WeakMap<CloudSession, AwsCredentials>();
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
            throw new Error('Não foi possível buscar os aparelhos. Tente de novo em instantes');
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
     * @param changes power, temperature, mode and/or fan level
     * @returns the state as it will be once the device applies the changes
     * @throws Error if a value is invalid or the cloud refuses
     */
    async send(cloud: CloudSession, deviceId: string, changes: AcChanges): Promise<AcState> {
        const { power, temperature, mode, fan } = changes;
        if (
            temperature !== undefined &&
            (!Number.isInteger(temperature) || temperature < MIN_TEMPERATURE || temperature > MAX_TEMPERATURE)
        ) {
            throw new Error(`A temperatura deve ficar entre ${MIN_TEMPERATURE} e ${MAX_TEMPERATURE} graus`);
        }

        const unknown = (value: number | undefined, names: string[]) => value !== undefined && !(value in names);
        if (unknown(mode, MODE_NAMES) || unknown(fan, FAN_NAMES)) {
            throw new Error('Essa opção não está disponível neste aparelho');
        }

        const current = await this.readProperties(cloud, deviceId);
        const wanted: Record<string, number | undefined> = {
            powerSwitch: power === undefined ? undefined : Number(power),
            targetTemperature: temperature,
            workMode: mode,
        };
        if (mode !== undefined) {
            // like the official app, a new mode drops turbo and eco; drying uses low fan
            Object.assign(wanted, { turbo: 0, ECO: 0, windSpeed: mode === AcMode.Dry ? TclWindSpeed.Low : TclWindSpeed.Auto });
        }
        if (fan !== undefined) {
            Object.assign(wanted, this.fanProperties(fan, current));
        }
        const desired = Object.fromEntries(
            Object.entries(wanted).filter(([name, value]) => value !== undefined && name in current),
        );

        const topic = encodeURIComponent(`$aws/things/${deviceId}/shadow/update`);
        await this.iot(cloud, `/topics/${topic}`, 'qos=1', {
            state: { desired },
            clientToken: `mobile_${Math.floor(Date.now() / 1000)}`,
        });
        return this.toState({ ...current, ...(desired as Record<string, number>) });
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
        const credentials = this.keys.get(cloud) ?? (await this.aws.getCredentials(cloud));
        this.keys.set(cloud, credentials);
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
            if (error instanceof Error && error.cause === 403) {
                throw new Error('Este aparelho não é compatível ou você não tem acesso a ele');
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
            fan: this.fanLevel(p),
            sevenGears: p.windSpeed7Gear !== undefined,
        };
    }

    /**
     * @param p TCL's properties
     * @returns the fan level (0 is auto, 7 is turbo), if the device has one
     */
    private fanLevel(p: Record<string, number>): number | undefined {
        if (p.windSpeed7Gear !== undefined) return p.windSpeed7Gear;
        switch (p.windSpeed) {
            case TclWindSpeed.Auto:
                return FanLevel.Auto;
            case TclWindSpeed.Low:
                return p.silenceSwitch === 1 ? FanLevel.Mute : FanLevel.Low;
            case TclWindSpeed.MidLow:
                return FanLevel.MidLow;
            case TclWindSpeed.Medium:
                return FanLevel.Medium;
            case TclWindSpeed.MidHigh:
                return FanLevel.MidHigh;
            case TclWindSpeed.High:
                return p.turbo === 1 ? FanLevel.Turbo : FanLevel.High;
            default:
                return undefined;
        }
    }

    /**
     * @param fan level chosen by the user
     * @param current TCL's properties, which tell the kind of fan the device has
     * @returns the properties that set that level
     */
    private fanProperties(fan: number, current: Record<string, number>): Record<string, number> {
        if (current.windSpeed7Gear !== undefined) {
            return { windSpeed7Gear: fan, windSpeedAutoSwitch: Number(fan === FanLevel.Auto) };
        }
        return {
            windSpeed: WIND_SPEEDS[fan as FanLevel],
            turbo: Number(fan === FanLevel.Turbo),
            silenceSwitch: Number(fan === FanLevel.Mute),
            highTemperatureWind: 0,
        };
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
