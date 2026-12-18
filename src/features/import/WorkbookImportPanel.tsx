import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  commitParsedWorkbook,
  type ImportResolutionMode,
} from '@/db/repositories/planRepository';
import type { ImportPreviewResult } from '@/domain/types/plan';
import {
  exportDatabaseBackup,
  triggerJsonDownload,
} from '@/services/backup/backupService';
import { useUiStore } from '@/stores/uiStore';

interface WorkbookImportPanelProps {
  onImported?: (planId: string) => void;
}

export function WorkbookImportPanel({ onImported }: WorkbookImportPanelProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pushToast = useUiStore((s) => s.pushToast);

  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [differentPlanChoice, setDifferentPlanChoice] = useState<
    'separate' | 'replace' | 'merge'
  >('separate');
  const [removeMissingEntities, setRemoveMissingEntities] = useState(false);
  const [backupDownloadedBeforeDestructive, setBackupDownloadedBeforeDestructive] =
    useState(false);
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false);

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setSelectedFileName(file.name);
    setParsing(true);
    setPreview(null);
    setBackupDownloadedBeforeDestructive(false);
    setRemoveMissingEntities(false);

    try {
      const { previewWorkbookFile } = await import('@/services/workbook/importService');
      const result = await previewWorkbookFile(file);
      setPreview(result);
    } catch (err) {
      pushToast({
        title: 'Failed to read workbook',
        description: err instanceof Error ? err.message : 'Unexpected parsing error.',
        tone: 'error',
      });
    } finally {
      setParsing(false);
    }
  };

  const handleExportBackupFirst = async () => {
    const payload = await exportDatabaseBackup();
    const stamp = new Date().toISOString().slice(0, 10);
    triggerJsonDownload(`ascend-backup-before-import-${stamp}.json`, payload);
    setBackupDownloadedBeforeDestructive(true);
    pushToast({
      title: 'Backup exported',
      description: 'JSON backup downloaded before destructive action.',
      tone: 'success',
    });
  };

  const executeCommit = async () => {
    if (!preview?.valid || !preview.parsed) return;
    setCommitting(true);
    try {
      const diff = preview.reimportDiff;
      let mode: ImportResolutionMode = 'fresh';
      if (diff?.mode === 'same_plan') {
        mode = 'same_plan_upsert';
      } else if (diff?.mode === 'different_plan') {
        mode =
          differentPlanChoice === 'replace'
            ? 'different_plan_replace'
            : differentPlanChoice === 'merge'
              ? 'different_plan_merge'
              : 'different_plan_separate';
      }

      const { planId, archivedOrphans } = await commitParsedWorkbook(preview.parsed, {
        mode,
        removeMissingEntities,
        replacePlanId:
          mode === 'different_plan_replace' ? diff?.existingPlanId : undefined,
        mergeIntoPlanId:
          mode === 'different_plan_merge' ? diff?.existingPlanId : undefined,
      });

      pushToast({
        title: 'Workbook imported',
        description:
          archivedOrphans > 0
            ? `Plan "${preview.parsed.meta.plan_title}" saved. ${archivedOrphans} removed task progress record(s) preserved as archived orphans.`
            : `Plan "${preview.parsed.meta.plan_title}" validated and persisted locally.`,
        tone: 'success',
      });

      setPreview(null);
      setSelectedFileName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      onImported?.(planId);
    } catch (err) {
      pushToast({
        title: 'Import transaction failed',
        description: err instanceof Error ? err.message : 'No data was modified.',
        tone: 'error',
      });
    } finally {
      setCommitting(false);
    }
  };

  const handleConfirmClick = () => {
    if (!preview?.valid || !preview.parsed) return;
    if (
      preview.reimportDiff?.mode === 'different_plan' &&
      differentPlanChoice === 'replace'
    ) {
      setReplaceConfirmOpen(true);
      return;
    }
    void executeCommit();
  };

  const errors = preview?.issues.filter((i) => i.severity === 'error') ?? [];

  return (
    <section
      aria-labelledby="xlsx-importer-heading"
      className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="xlsx-importer-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]"
          >
            <FileSpreadsheet aria-hidden="true" className="h-5 w-5 text-[var(--accent-jade)]" />
            Canonical Workbook Importer (.xlsx)
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Parses locally in a Web Worker, validates all 8 lowercase sheets, DAG edges, civil
            dates (Asia/Kolkata), and daily target counts before any database write.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 font-mono text-xs text-[var(--text-muted)]">
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
          Local-only · Max 10 MiB
        </span>
      </div>

      <div className="mt-5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[var(--text-primary)]"
        >
          Select canonical Ascend workbook (`.xlsx`)
        </label>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Required tabs: <code className="font-mono">meta</code>,{' '}
          <code className="font-mono">days</code>, <code className="font-mono">nodes</code>,{' '}
          <code className="font-mono">edges</code>, <code className="font-mono">tasks</code>,{' '}
          <code className="font-mono">resources</code>,{' '}
          <code className="font-mono">sql_schema</code>, <code className="font-mono">schema</code>
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
            className="block w-full max-w-md cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-jade)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--accent-jade-fg)]"
          />
          {parsing ? (
            <span className="inline-flex items-center gap-2 text-xs text-[var(--accent-jade)]">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Validating {selectedFileName}…
            </span>
          ) : null}
        </div>
      </div>

      {preview ? (
        <div className="mt-6 space-y-5">
          {/* Status Banner */}
          <div
            role="status"
            className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 ${
              preview.valid
                ? 'border-[var(--accent-jade)]/50 bg-[var(--accent-jade-soft)]'
                : 'border-[var(--accent-danger)]/50 bg-[var(--accent-danger-soft)]'
            }`}
          >
            <div className="flex items-center gap-3">
              {preview.valid ? (
                <CheckCircle2 aria-hidden="true" className="h-5 w-5 text-[var(--accent-jade)]" />
              ) : (
                <AlertCircle aria-hidden="true" className="h-5 w-5 text-[var(--accent-danger)]" />
              )}
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {preview.valid
                    ? `Dry-run passed: ${preview.parsed?.meta.plan_title}`
                    : `Validation failed with ${errors.length} error(s) — no data imported`}
                </p>
                {preview.dateRange ? (
                  <p className="font-mono text-xs text-[var(--text-muted)]">
                    Window: {preview.dateRange.start} → {preview.dateRange.end} · Plan ID:{' '}
                    {preview.parsed?.meta.plan_id ?? 'N/A'}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Counts Preview */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {[
              { label: 'Days', value: preview.counts.days },
              { label: 'Nodes', value: preview.counts.nodes },
              { label: 'Edges', value: preview.counts.edges },
              { label: 'Total Tasks', value: preview.counts.tasks },
              { label: 'DSA / SQL', value: `${preview.counts.dsaTasks} / ${preview.counts.sqlTasks}` },
              { label: 'CS / Design', value: `${preview.counts.csTasks} / ${preview.counts.designTasks}` },
              {
                label: 'Milestones / Mocks',
                value: `${preview.counts.milestoneTasks} / ${preview.counts.mockTasks}`,
              },
              { label: 'Resources', value: preview.counts.resources },
              { label: 'Planned Hours', value: preview.counts.totalPlannedHours },
              { label: 'App Target', value: preview.counts.totalApplicationTarget },
              { label: 'SQL Schema Cols', value: preview.counts.sqlSchemaColumns },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {stat.label}
                </p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Reimport / Multi-plan Diff & Resolution */}
          {preview.valid && preview.reimportDiff && preview.reimportDiff.mode !== 'fresh' ? (
            <div className="rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] p-4">
              {preview.reimportDiff.mode === 'same_plan' ? (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Same plan reimport detected ({preview.reimportDiff.existingPlanId})
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Progress on matching task IDs is always preserved. Diff summary: Days (+
                    {preview.reimportDiff.daysAdded} / ~{preview.reimportDiff.daysChanged} / -
                    {preview.reimportDiff.daysRemoved}), Nodes (+
                    {preview.reimportDiff.nodesAdded} / ~{preview.reimportDiff.nodesChanged} / -
                    {preview.reimportDiff.nodesRemoved}), Tasks (+
                    {preview.reimportDiff.tasksAdded} / ~{preview.reimportDiff.tasksChanged} / -
                    {preview.reimportDiff.tasksRemoved}).
                  </p>
                  {preview.reimportDiff.tasksRemoved > 0 ? (
                    <label className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={removeMissingEntities}
                        onChange={(e) => setRemoveMissingEntities(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        Remove {preview.reimportDiff.tasksRemoved} missing task(s) from the active
                        syllabus (existing progress on {preview.reimportDiff.orphanedProgressCount}{' '}
                        task(s) will be preserved as archived orphans).
                      </span>
                    </label>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Different plan detected (current: {preview.reimportDiff.existingPlanTitle})
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs text-[var(--text-primary)]">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="different-plan-mode"
                        value="separate"
                        checked={differentPlanChoice === 'separate'}
                        onChange={() => setDifferentPlanChoice('separate')}
                      />
                      Store as separate plan (keep existing)
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="different-plan-mode"
                        value="merge"
                        checked={differentPlanChoice === 'merge'}
                        onChange={() => setDifferentPlanChoice('merge')}
                      />
                      Merge into existing plan ID
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="different-plan-mode"
                        value="replace"
                        checked={differentPlanChoice === 'replace'}
                        onChange={() => setDifferentPlanChoice('replace')}
                      />
                      Replace existing plan entities
                    </label>
                  </div>
                  {differentPlanChoice === 'replace' ? (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleExportBackupFirst()}
                        className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                        Export JSON Backup First
                      </button>
                      {backupDownloadedBeforeDestructive ? (
                        <span className="text-xs font-medium text-[var(--accent-jade)]">
                          Backup saved
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}

          {/* Validation Issues Table */}
          {preview.issues.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="visually-hidden">Workbook validation issues</caption>
                <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Sheet
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Row
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Column
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Value
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Issue &amp; Fix Suggestion
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  {preview.issues.slice(0, 50).map((issue, idx) => (
                    <tr key={`${issue.sheet}-${issue.row}-${issue.column}-${idx}`}>
                      <td className="px-3 py-2 font-mono">{issue.sheet}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{issue.row}</td>
                      <td className="px-3 py-2 font-mono">{issue.column}</td>
                      <td className="max-w-36 truncate px-3 py-2 font-mono text-[var(--accent-danger)]">
                        {issue.value || '—'}
                      </td>
                      <td className="px-3 py-2">
                        <p className="font-medium text-[var(--text-primary)]">{issue.message}</p>
                        <p className="mt-0.5 text-[var(--text-muted)]">{issue.suggestion}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.issues.length > 50 ? (
                <p className="bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  Showing first 50 of {preview.issues.length} validation issues.
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Confirm Import Button */}
          {preview.valid ? (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setSelectedFileName('');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={committing}
                onClick={handleConfirmClick}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)] hover:opacity-95 disabled:opacity-60"
              >
                <Upload aria-hidden="true" className="h-4 w-4" />
                {committing ? 'Importing…' : 'Confirm Atomic Import'}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={replaceConfirmOpen}
        title="Replace existing plan?"
        description="Replacing deletes the previous plan's days, nodes, edges, tasks, and resources. Export a JSON backup first if you want a snapshot of your current data."
        confirmLabel="Replace Plan"
        destructive
        onCancel={() => setReplaceConfirmOpen(false)}
        onConfirm={() => {
          setReplaceConfirmOpen(false);
          void executeCommit();
        }}
      />
    </section>
  );
}
