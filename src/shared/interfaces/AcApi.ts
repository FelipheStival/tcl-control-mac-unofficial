import type { Device } from './Device';
import type { AcChanges } from './AcChanges';
import type { AcStateResult } from './AcStateResult';
import type { DeviceListResult } from './DeviceListResult';
import type { LoginInput } from './LoginInput';
import type { LoginResult } from './LoginResult';

export interface AcApi {
    login(input: LoginInput): Promise<LoginResult>;
    // the devices the user added
    listDevices(): Promise<DeviceListResult>;
    // the ones in the account that were not added yet
    searchDevices(): Promise<DeviceListResult>;
    addDevice(device: Device): Promise<void>;
    removeDevice(deviceId: string): Promise<void>;
    hasSession(): Promise<boolean>;
    logout(): Promise<void>;
    readDevice(deviceId: string): Promise<AcStateResult>;
    sendDevice(deviceId: string, changes: AcChanges): Promise<AcStateResult>;
}
