import { create } from 'zustand';
import type { StorageQuotaSnapshot } from '@/services/pwa/storageQuota';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaState {
  installPrompt: BeforeInstallPromptEvent | null;
  needRefresh: boolean;
  offlineReady: boolean;
  applyUpdate: (() => Promise<void>) | null;
  storageSnapshot: StorageQuotaSnapshot | null;
  setInstallPrompt: (ev: BeforeInstallPromptEvent | null) => void;
  setSwStatus: (patch: {
    needRefresh?: boolean;
    offlineReady?: boolean;
    applyUpdate?: (() => Promise<void>) | null;
  }) => void;
  setStorageSnapshot: (snap: StorageQuotaSnapshot) => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export const usePwaStore = create<PwaState>((set, get) => ({
  installPrompt: null,
  needRefresh: false,
  offlineReady: false,
  applyUpdate: null,
  storageSnapshot: null,
  setInstallPrompt: (installPrompt) => set({ installPrompt }),
  setSwStatus: (patch) =>
    set((prev) => ({
      needRefresh: patch.needRefresh ?? prev.needRefresh,
      offlineReady: patch.offlineReady ?? prev.offlineReady,
      applyUpdate: patch.applyUpdate !== undefined ? patch.applyUpdate : prev.applyUpdate,
    })),
  setStorageSnapshot: (storageSnapshot) => set({ storageSnapshot }),
  triggerInstall: async () => {
    const ev = get().installPrompt;
    if (!ev) return 'unavailable';
    await ev.prompt();
    const res = await ev.userChoice;
    if (res.outcome === 'accepted') {
      set({ installPrompt: null });
    }
    return res.outcome;
  },
}));
