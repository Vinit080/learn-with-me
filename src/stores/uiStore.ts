import { create } from 'zustand';
import type { ColorSchemePreference } from '@/domain/types/app';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  createdAt: number;
}

interface UiState {
  colorScheme: ColorSchemePreference;
  reducedMotion: boolean;
  commandPaletteOpen: boolean;
  mobileMoreOpen: boolean;
  toasts: ToastItem[];
  lastAnnouncement: string;
  setColorScheme: (scheme: ColorSchemePreference) => void;
  setReducedMotion: (reduced: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setMobileMoreOpen: (open: boolean) => void;
  pushToast: (toast: Omit<ToastItem, 'id' | 'createdAt'>) => string;
  dismissToast: (id: string) => void;
}

function readStoredScheme(): ColorSchemePreference {
  try {
    const val = localStorage.getItem('ascend:color-scheme');
    if (val === 'light' || val === 'dark' || val === 'light dark') {
      return val;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function readStoredReducedMotion(): boolean {
  try {
    return localStorage.getItem('ascend:reduced-motion') === 'true';
  } catch {
    return false;
  }
}

export function applyColorSchemeToDocument(scheme: ColorSchemePreference): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', scheme);
  }
  try {
    localStorage.setItem('ascend:color-scheme', scheme);
  } catch {
    // Ignore storage errors
  }
}

export function applyReducedMotionToDocument(reduced: boolean): void {
  if (typeof document === 'undefined') return;
  if (reduced) {
    document.documentElement.dataset.reducedMotion = 'true';
  } else {
    delete document.documentElement.dataset.reducedMotion;
  }
  try {
    localStorage.setItem('ascend:reduced-motion', String(reduced));
  } catch {
    // Ignore storage errors
  }
}

export const useUiStore = create<UiState>((set) => ({
  colorScheme: readStoredScheme(),
  reducedMotion: readStoredReducedMotion(),
  commandPaletteOpen: false,
  mobileMoreOpen: false,
  toasts: [],
  lastAnnouncement: '',

  setColorScheme: (scheme) => {
    applyColorSchemeToDocument(scheme);
    set({ colorScheme: scheme });
  },

  setReducedMotion: (reduced) => {
    applyReducedMotionToDocument(reduced);
    set({ reducedMotion: reduced });
  },

  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setMobileMoreOpen: (open) => set({ mobileMoreOpen: open }),

  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const text = toast.description ? `${toast.title}. ${toast.description}` : toast.title;

    if (typeof document !== 'undefined') {
      const navDoc = document as Document & { ariaNotify?: (msg: string) => void };
      if (typeof navDoc.ariaNotify === 'function') {
        navDoc.ariaNotify(text);
      }
    }

    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id, createdAt: Date.now() }],
      lastAnnouncement: text,
    }));

    return id;
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
