import { registerSW } from 'virtual:pwa-register';
import { readStorageEstimate } from '@/services/pwa/storageQuota';
import {
  usePwaStore,
  type BeforeInstallPromptEvent,
} from '@/stores/pwaStore';
import { useUiStore } from '@/stores/uiStore';

export function initPwaLifecycle(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    usePwaStore.getState().setInstallPrompt(e as BeforeInstallPromptEvent);
  });

  window.addEventListener('appinstalled', () => {
    usePwaStore.getState().setInstallPrompt(null);
    useUiStore.getState().pushToast({
      title: 'Ascend installed locally',
      tone: 'success',
    });
  });

  if ('serviceWorker' in navigator) {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        usePwaStore.getState().setSwStatus({
          needRefresh: true,
          applyUpdate: () => updateSW(true),
        });
      },
      onOfflineReady() {
        usePwaStore.getState().setSwStatus({ offlineReady: true });
        useUiStore.getState().pushToast({
          title: 'Offline shell cached',
          description: 'Ascend is ready for offline study in this browser.',
          tone: 'success',
        });
      },
    });
  }

  void readStorageEstimate().then((snap) => {
    usePwaStore.getState().setStorageSnapshot(snap);
    if (snap.nearLimit) {
      useUiStore.getState().pushToast({
        title: 'Browser storage quota above 80%',
        description: 'Export a JSON backup in Settings soon to prevent QuotaExceededError.',
        tone: 'warning',
      });
    }
  });
}
