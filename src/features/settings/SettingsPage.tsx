import { account } from '@/db/learners';
import {
  Database,
  Download,
  HardDrive,
  Info,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { setActivePlanId } from '@/db/repositories/planRepository';
import type { ColorSchemePreference } from '@/domain/types/app';
import { QuickRoadmapBuilder } from '@/features/import/QuickRoadmapBuilder';
import { WorkbookImportPanel } from '@/features/import/WorkbookImportPanel';
import { PlacementCard } from '@/features/journey/PlacementCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import {
  exportDatabaseBackup,
  resetAllLocalData,
  restoreDatabaseBackup,
  triggerJsonDownload,
  validateBackupJson,
} from '@/services/backup/backupService';
import {
  formatBytes,
  isQuotaExceededError,
  readStorageEstimate,
} from '@/services/pwa/storageQuota';
import { usePwaStore } from '@/stores/pwaStore';
import { useUiStore } from '@/stores/uiStore';

export function SettingsPage() {
  const { activePlan, allPlans, importHistory } = useActivePlan();
  const colorScheme = useUiStore((s) => s.colorScheme);
  const setColorScheme = useUiStore((s) => s.setColorScheme);
  const reducedMotion = useUiStore((s) => s.reducedMotion);
  const setReducedMotion = useUiStore((s) => s.setReducedMotion);
  const pushToast = useUiStore((s) => s.pushToast);

  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);
  const offlineReady = usePwaStore((s) => s.offlineReady);
  const storageSnapshot = usePwaStore((s) => s.storageSnapshot);
  const setStorageSnapshot = usePwaStore((s) => s.setStorageSnapshot);

  useEffect(() => {
    void readStorageEstimate().then(setStorageSnapshot);
  }, [setStorageSnapshot]);

  const restoreInputId = useId();
  const [restoreCandidate, setRestoreCandidate] = useState<{
    filename: string;
    planCount: number;
    taskProgressCount: number;
    rawPayload: ReturnType<typeof validateBackupJson>['payload'];
  } | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(() => {
    try {
      return localStorage.getItem('ascend:hide-storage-notice') === 'true';
    } catch {
      return false;
    }
  });

  const handleExportBackup = async () => {
    const payload = await exportDatabaseBackup();
    const stamp = new Date().toISOString().slice(0, 10);
    triggerJsonDownload(`ascend-backup-${stamp}.json`, payload);
    pushToast({
      title: 'JSON backup exported',
      description: 'Includes imported plans, progress, notes, applications, and sessions.',
      tone: 'success',
    });
  };

  const handleSelectRestoreFile = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    const parsed = validateBackupJson(text);
    if (!parsed.valid || !parsed.payload) {
      pushToast({
        title: 'Invalid backup JSON',
        description: parsed.error ?? 'Backup schema validation failed.',
        tone: 'error',
      });
      return;
    }
    setRestoreCandidate({
      filename: file.name,
      planCount: parsed.payload.plans.length,
      taskProgressCount: parsed.payload.taskProgress.length,
      rawPayload: parsed.payload,
    });
  };

  const confirmRestore = async () => {
    if (!restoreCandidate?.rawPayload) return;
    try {
      await restoreDatabaseBackup(restoreCandidate.rawPayload);
      setRestoreCandidate(null);
      pushToast({
        title: 'Backup restored',
        description: 'All local IndexedDB tables have been restored from JSON.',
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: isQuotaExceededError(err) ? 'Browser storage quota exceeded' : 'Restore failed',
        description: isQuotaExceededError(err)
          ? 'Free browser site storage before restoring this backup.'
          : err instanceof Error
            ? err.message
            : 'Unable to restore backup.',
        tone: 'error',
      });
    }
  };

  const confirmReset = async () => {
    await resetAllLocalData();
    setResetDialogOpen(false);
    pushToast({
      title: 'Local database cleared',
      description: 'Plans and progress have been removed for the current learner.',
      tone: 'warning',
    });
  };

  const themeOptions: Array<{
    value: ColorSchemePreference;
    label: string;
    icon: typeof Moon;
  }> = [
    { value: 'dark', label: 'Dark (Default)', icon: Moon },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'light dark', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings &amp; Canonical Data
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Local-first browser storage via IndexedDB. Progress is device-specific — export a JSON
          backup regularly.
        </p>
      </div>

      {/* Calm Dismissible Local-First Info Note */}
      {!noticeDismissed ? (
        <div
          role="note"
          className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm"
        >
          <div className="flex items-start gap-2.5">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-jade)]" />
            <p className="text-xs leading-5 text-[var(--text-muted)]">
              <strong className="font-semibold text-[var(--text-primary)]">Saved locally:</strong>{' '}
              Your roadmap and progress persist automatically in this browser&apos;s IndexedDB.
              Export a JSON backup below before clearing site data or switching devices.
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss storage note"
            onClick={() => {
              setNoticeDismissed(true);
              try {
                localStorage.setItem('ascend:hide-storage-notice', 'true');
              } catch {
                // ignore
              }
            }}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* 1-Click Role / Language Roadmap Generator */}
      <QuickRoadmapBuilder />

      {/* Workbook Importer */}
      <div id="import">
        <WorkbookImportPanel />
      </div>

      {/* Appearance & Accessibility */}
      <section
        aria-labelledby="appearance-heading"
        className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <h2 id="appearance-heading" className="text-lg font-semibold text-[var(--text-primary)]">
          Appearance &amp; Accessibility
        </h2>

        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Color Theme</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Uses native CSS <code className="font-mono">color-scheme</code> and{' '}
              <code className="font-mono">light-dark()</code> tokens.
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Color theme">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = colorScheme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setColorScheme(opt.value)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                      active
                        ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Motion Preference</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Respects OS <code className="font-mono">prefers-reduced-motion</code> and lets you
              disable transitions explicitly.
            </p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
              />
              Enable reduced motion across Ascend UI
            </label>
          </div>
        </div>
      </section>

      {/* PWA Install & Storage Quota Monitor */}
      <section
        aria-labelledby="pwa-storage-heading"
        className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2
              id="pwa-storage-heading"
              className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]"
            >
              <HardDrive aria-hidden="true" className="h-5 w-5 text-[var(--accent-jade)]" />
              Offline PWA &amp; Storage Quota
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Monitor browser IndexedDB capacity and install Ascend as an offline desktop/mobile app.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {installPrompt ? (
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-slate-950"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                Install Ascend App
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void readStorageEstimate().then(setStorageSnapshot)}
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Refresh Storage Readout
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 font-mono text-xs">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <span className="text-[var(--text-muted)]">Storage Used: </span>
            <strong className="text-[var(--text-primary)]">
              {storageSnapshot?.supported
                ? `${formatBytes(storageSnapshot.usageBytes)} / ${formatBytes(storageSnapshot.quotaBytes)}`
                : 'Unavailable in this browser'}
            </strong>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <span className="text-[var(--text-muted)]">Quota Utilization: </span>
            <strong className={storageSnapshot?.nearLimit ? 'text-[var(--accent-amber)]' : 'text-[var(--accent-jade)]'}>
              {storageSnapshot?.percentUsed !== null && storageSnapshot?.percentUsed !== undefined
                ? `${storageSnapshot.percentUsed}%`
                : 'N/A'}
            </strong>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <span className="text-[var(--text-muted)]">Offline Cache: </span>
            <strong className="text-[var(--text-primary)]">
              {offlineReady ? 'Ready' : 'Standard browser cache'}
            </strong>
          </div>
        </div>

        {storageSnapshot?.nearLimit ? (
          <div
            role="alert"
            className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200"
          >
            <span>
              Storage quota exceeds 80%. Export a JSON backup now before IndexedDB approaches
              capacity limits.
            </span>
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="shrink-0 rounded bg-amber-400 px-2.5 py-1 font-semibold text-slate-950"
            >
              Export Backup
            </button>
          </div>
        ) : null}

        {!installPrompt ? (
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            If your browser does not show an automatic Install button (for example Safari or when
            already installed), open your browser menu and select &quot;Install App&quot; or
            &quot;Add to Home Screen&quot;.
          </p>
        ) : null}
      </section>

      <PlacementCard />

      {/* Plans & Backup / Restore */}
      <section
        aria-labelledby="backup-heading"
        className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="backup-heading"
              className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]"
            >
              <Database aria-hidden="true" className="h-5 w-5 text-[var(--accent-jade)]" />
              Plans, Backup &amp; Reset
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Active plans stored locally: {allPlans.length}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-jade-fg)] hover:opacity-95"
            >
              <Download aria-hidden="true" className="h-4 w-4" />
              Export JSON Backup
            </button>

            <label
              htmlFor={restoreInputId}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Upload aria-hidden="true" className="h-4 w-4" />
              Restore JSON
            </label>
            <input
              id={restoreInputId}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleSelectRestoreFile(e.target.files?.[0] ?? null)}
              className="visually-hidden"
            />

            {!account && <button
              type="button"
              onClick={() => setResetDialogOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--accent-danger)] bg-[var(--accent-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-danger)] hover:opacity-95"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Reset learner data
            </button>}
          </div>
        </div>

        {allPlans.length > 0 ? (
          <div className="mt-5 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Stored Plans
            </p>
            <ul className="space-y-2">
              {allPlans.map((plan) => {
                const isActive = plan.plan_id === activePlan?.plan_id;
                return (
                  <li
                    key={plan.plan_id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {plan.plan_title}
                      </p>
                      <p className="font-mono text-xs text-[var(--text-muted)]">
                        {plan.plan_id} · {plan.start_date} to {plan.end_date} · v
                        {plan.schema_version}
                      </p>
                    </div>
                    {isActive ? (
                      <span className="rounded-full bg-[var(--accent-jade-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-jade)]">
                        Active Plan
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void setActivePlanId(plan.plan_id)}
                        className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        Switch Active
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {importHistory.length > 0 ? (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recent Imports
            </p>
            <ul className="mt-2 space-y-1.5 font-mono text-xs text-[var(--text-muted)]">
              {importHistory.map((h) => (
                <li key={h.id ?? `${h.plan_id}-${h.imported_at}`}>
                  {h.imported_at.slice(0, 19).replace('T', ' ')} · {h.plan_id} ({h.mode}) ·{' '}
                  {h.counts.days}d / {h.counts.nodes}n / {h.counts.tasks}t · fp:
                  {h.fingerprint.slice(0, 8)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={restoreCandidate !== null}
        title="Restore JSON backup?"
        description={
          restoreCandidate
            ? `File "${restoreCandidate.filename}" contains ${restoreCandidate.planCount} plan(s) and ${restoreCandidate.taskProgressCount} task progress record(s). Restoring replaces the current workspace. ${account ? "This change will sync to all your devices." : "Other profiles are unchanged."}`
            : ''
        }
        confirmLabel="Restore Backup"
        destructive
        onCancel={() => setRestoreCandidate(null)}
        onConfirm={() => void confirmRestore()}
      />

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset this learner’s data?"
        description="This permanently clears all imported plans, progress, notes, applications, sessions, and other database records for the current learner only."
        confirmLabel="Delete this learner’s data"
        destructive
        onCancel={() => setResetDialogOpen(false)}
        onConfirm={() => void confirmReset()}
      />
    </div>
  );
}
