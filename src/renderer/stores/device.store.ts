import { create } from 'zustand';
import type { DeviceState } from '../../shared/interfaces/DeviceState';

export const useDeviceStore = create<DeviceState>()((set, get) => ({
    devices: [],
    loading: true,
    selected: null,
    select: (selected) => set({ selected }),
    load: async () => {
        // a list already on screen stays there while it is read again
        set({ loading: get().devices.length === 0 });
        const { devices } = await window.ac.listDevices();
        set({ loading: false, devices });
        // the names show at once; the dots arrive as each device answers
        await get().loadPower();
    },
    remove: async (deviceId) => {
        await window.ac.removeDevice(deviceId);
        set({ devices: get().devices.filter(({ id }) => id !== deviceId) });
    },
    power: {},
    loadPower: async () => {
        await Promise.all(
            get().devices.map(async ({ id }) => {
                const result = await window.ac.readDevice(id).catch(() => undefined);
                const on = result?.state?.power;
                set(({ power }) => {
                    const next = { ...power };
                    if (on === undefined) delete next[id];
                    else next[id] = on;
                    return { power: next };
                });
            }),
        );
    },
}));
