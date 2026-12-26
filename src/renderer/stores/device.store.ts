import { create } from 'zustand';
import type { DeviceState } from '../../shared/interfaces/DeviceState';

export const useDeviceStore = create<DeviceState>()((set) => ({
    devices: [],
    loading: true,
    error: '',
    selected: null,
    select: (selected) => set({ selected }),
    load: async () => {
        set({ loading: true, error: '' });
        const result = await window.ac
            .listDevices()
            .catch(() => ({ ok: false, devices: [], error: 'Não foi possível buscar os aparelhos' }));
        set({ loading: false, devices: result.devices, error: result.error ?? '' });
    },
}));
