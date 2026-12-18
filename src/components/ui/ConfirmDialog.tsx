import { useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClose={() => {
        if (open) onCancel();
      }}
    >
      <div className="p-6">
        <h1 id={titleId} className="text-lg font-semibold text-[var(--text-primary)]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{description}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {destructive ? (
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-lg border border-[var(--accent-danger)] bg-[var(--accent-danger-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent-danger)] hover:opacity-90"
            >
              {confirmLabel}
            </button>
          ) : null}
          <button
            type="button"
            autoFocus={destructive}
            onClick={onCancel}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            {cancelLabel}
          </button>
          {!destructive ? (
            <button
              type="button"
              autoFocus
              onClick={onConfirm}
              className="rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)] hover:opacity-95"
            >
              {confirmLabel}
            </button>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
