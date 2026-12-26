import { create } from 'zustand';
import type { DeviceState } from '../../shared/interfaces/DeviceState';

export const useDeviceStore = create<DeviceState>()((set, get) => ({
    devices: [],
    loading: true,
    error: '',
    selected: null,
    select: (selected) => set({ selected }),
    load: async (refresh) => {
        // a list already on screen stays there while it is fetched again
        set({ loading: get().devices.length === 0, error: '' });
        const result = await window.ac
            .listDevices(refresh)
            .catch(() => ({ ok: false, devices: [], error: 'Não foi possível buscar os aparelhos' }));
        set({ loading: false, devices: result.devices, error: result.error ?? '' });
        // the names show at once; the dots arrive as each device answers
        await get().loadPower();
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
