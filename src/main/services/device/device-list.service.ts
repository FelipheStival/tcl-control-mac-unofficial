import type { Device } from '../../../shared/interfaces/Device';
import type { StorageService } from '../storage.service';
import type { CloudAccessService } from '../tcl/cloud-access.service';
import type { AcService } from './ac.service';

/**
 * The air conditioners the user chose to have in the list.
 */
export class DeviceListService {
    /**
     * @param access runs requests in the TCL cloud
     * @param devices asks the cloud for the account's air conditioners
     * @param saved keeps the list
     */
    constructor(
        private readonly access: Pick<CloudAccessService, 'run'>,
        private readonly devices: Pick<AcService, 'list'>,
        private readonly saved: Pick<StorageService<Device[]>, 'load' | 'save' | 'clear'>,
    ) {}

    /**
     * @returns the devices added, without asking the cloud
     */
    async added(): Promise<Device[]> {
        return (await this.saved.load()) ?? [];
    }

    /**
     * @returns the devices of the account that were not added yet
     * @throws Error if the cloud cannot be reached or the session expired
     */
    async search(): Promise<Device[]> {
        const found = await this.access.run((access) => this.devices.list(access));
        const known = new Set((await this.added()).map(({ id }) => id));
        return found.filter(({ id }) => !known.has(id));
    }

    /**
     * @param device one returned by search
     */
    async add(device: Device): Promise<void> {
        const others = (await this.added()).filter(({ id }) => id !== device.id);
        await this.saved.save([...others, device]);
    }

    /**
     * @param deviceId id of the device to take out of the list
     */
    async remove(deviceId: string): Promise<void> {
        await this.saved.save((await this.added()).filter(({ id }) => id !== deviceId));
    }

    /**
     * Empties the list.
     */
    async clear(): Promise<void> {
        await this.saved.clear();
    }
}
