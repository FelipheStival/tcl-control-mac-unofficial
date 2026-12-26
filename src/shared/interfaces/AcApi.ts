import type { AcChanges } from './AcChanges';
import type { AcStateResult } from './AcStateResult';
import type { DeviceListResult } from './DeviceListResult';
import type { LoginInput } from './LoginInput';
import type { LoginResult } from './LoginResult';

export interface AcApi {
    login(input: LoginInput): Promise<LoginResult>;
    listDevices(): Promise<DeviceListResult>;
    hasSession(): Promise<boolean>;
    logout(): Promise<void>;
    readDevice(deviceId: string): Promise<AcStateResult>;
    sendDevice(deviceId: string, changes: AcChanges): Promise<AcStateResult>;
}
