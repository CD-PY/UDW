import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { STORE_INFO } from '../data/mockData';

const DEFAULT_KITCHEN_CONFIG = {
  twoTapMode: true,
  showStationFilter: true,
  showBatching: true,
  showWaitWarning: true,
};

export const useSettingsStore = create(
  persist(
    (set, get) => ({
      kdsConfig: DEFAULT_KITCHEN_CONFIG,
      storeConfig: {
        name: STORE_INFO.name,
        address: STORE_INFO.address,
        phone: STORE_INFO.phone,
        website: STORE_INFO.website,
        bankId: STORE_INFO.vietQr.bankId,
        accountNo: STORE_INFO.vietQr.accountNo,
        accountName: STORE_INFO.vietQr.accountName,
        serviceCooldownSeconds: 60,
        idleWarningMinutes: 120,
      },

      toggleKdsOption: (key) =>
        set((state) => ({
          kdsConfig: {
            ...state.kdsConfig,
            [key]: !state.kdsConfig[key],
          },
        })),

      saveStoreSettings: async (form) => {
        const { kdsConfig } = get();
        set({ storeConfig: form });

        if (isFirebaseConfigured && db) {
          await setDoc(
            doc(db, 'store_config', 'public'),
            {
              storeName: form.name,
              address: form.address,
              phone: form.phone,
              website: form.website,
              serviceCooldownSeconds: Number(form.serviceCooldownSeconds) || 60,
              idleWarningMinutes: Number(form.idleWarningMinutes) || 120,
              kitchenConfig: kdsConfig,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );

          await setDoc(
            doc(db, 'store_config', 'private'),
            {
              bankId: form.bankId,
              accountNo: form.accountNo,
              accountName: form.accountName,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
      },
    }),
    { name: 'udw-settings-storage' }
  )
);
