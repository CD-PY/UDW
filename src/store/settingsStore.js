import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useSettingsStore = create(
  persist(
    (set) => ({
      kdsConfig: {
        twoTapMode: true,
        showStationFilter: true,
        showBatching: true,
        showWaitWarning: true,
      },
      toggleKdsOption: (key) =>
        set((state) => ({
          kdsConfig: {
            ...state.kdsConfig,
            [key]: !state.kdsConfig[key],
          },
        })),
    }),
    { name: 'udw-settings-storage' }
  )
);
