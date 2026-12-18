import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useUiStore, type ToastItem } from '@/stores/uiStore';

function ToastCard({
  toast,
  onDismiss,
  onRegisterEl,
}: {
  toast: ToastItem;
  onDismiss: (id: string, returnFocusFromButton: boolean) => void;
  onRegisterEl: (id: string, el: HTMLElement | null) => void;
}) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;
    onRegisterEl(toast.id, el);
    el.setAttribute('popover', 'manual');
    try {
      if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) {
        el.showPopover();
      }
    } catch {
      // Fallback visible if popover API unsupported in test jsdom
    }
    const timer = window.setTimeout(() => {
      if (!el.contains(document.activeElement)) {
        onDismiss(toast.id, false);
      }
    }, 6000);
    return () => {
      window.clearTimeout(timer);
      onRegisterEl(toast.id, null);
      try {
        if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Ignore
      }
    };
  }, [toast.id, onDismiss, onRegisterEl]);

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning'
        ? AlertTriangle
        : toast.tone === 'error'
          ? XCircle
          : Info;

  const toneColor =
    toast.tone === 'success'
      ? 'text-[var(--accent-jade)]'
      : toast.tone === 'warning'
        ? 'text-[var(--accent-amber-text)]'
        : toast.tone === 'error'
          ? 'text-[var(--accent-danger)]'
          : 'text-[var(--text-primary)]';

  return (
    <div
      ref={popoverRef}
      className="pointer-events-auto m-0 flex w-full max-w-sm items-start gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 text-sm text-[var(--text-primary)] shadow-xl"
      style={{ position: 'static', inset: 'auto' }}
    >
      <Icon aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${toneColor}`} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-5">{toast.title}</p>
        {toast.description && (
          <p className="mt-1 text-xs leading-4 text-[var(--text-muted)]">{toast.description}</p>
        )}
      </div>
      <button
        type="button"
        aria-label={`Close notification: ${toast.title}`}
        onClick={() => onDismiss(toast.id, true)}
        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastRegion() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const lastAnnouncement = useUiStore((s) => s.lastAnnouncement);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const inToastRegion = target.closest('[data-toast-region="true"]');
      if (!inToastRegion) {
        previousFocusRef.current = target;
      }
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);

  const registerEl = (id: string, el: HTMLElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  };

  const handleDismiss = (id: string, fromButton: boolean) => {
    const idx = toasts.findIndex((t) => t.id === id);
    const remaining = toasts.filter((t) => t.id !== id);
    dismissToast(id);
    if (fromButton) {
      window.requestAnimationFrame(() => {
        const nextToast = remaining[idx] ?? remaining[idx - 1];
        if (nextToast) {
          const nextEl = itemRefs.current.get(nextToast.id);
          const btn = nextEl?.querySelector('button');
          btn?.focus();
        } else if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
          previousFocusRef.current.focus();
        }
      });
    }
  };

  return (
    <>
      <p className="visually-hidden">Notification announcements</p>
      <div aria-live="polite" className="visually-hidden">
        {lastAnnouncement}
      </div>
      <div
        role="region"
        aria-label="Notifications"
        data-toast-region="true"
        className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[min(92dvw,24rem)] flex-col gap-2 md:bottom-4"
      >
        {toasts.map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismiss={handleDismiss}
            onRegisterEl={registerEl}
          />
        ))}
      </div>
    </>
  );
}
