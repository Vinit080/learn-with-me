import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  GripVertical,
  LayoutGrid,
  Plus,
  Table2,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  createApplication,
  deleteApplication,
  updateApplication,
} from '@/db/repositories/careerRepository';
import {
  APPLICATION_STAGE_ORDER,
  normalizeApplicationKey,
} from '@/domain/calculations/career';
import type { ApplicationRecord, ApplicationStage } from '@/domain/types/app';
import { useUiStore } from '@/stores/uiStore';

const STAGE_META: Record<
  ApplicationStage,
  { label: string; badge: string; helper?: string }
> = {
  draft: {
    label: 'Draft',
    label_short: 'Draft',
    badge: 'bg-slate-500/20 text-[var(--text-muted)]',
    helper: 'Excluded from 300 submitted count',
  } as { label: string; badge: string; helper?: string },
  applied: { label: 'Applied', badge: 'bg-sky-500/20 text-sky-300' },
  oa: { label: 'OA', badge: 'bg-amber-500/20 text-amber-300' },
  interview: { label: 'Interview', badge: 'bg-purple-500/20 text-purple-300' },
  offer: { label: 'Offer', badge: 'bg-emerald-500/20 text-emerald-300' },
  rejected: { label: 'Rejected', badge: 'bg-rose-500/15 text-rose-300' },
  withdrawn: { label: 'Withdrawn', badge: 'bg-zinc-500/20 text-[var(--text-muted)]' },
};

const COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

type SortKey = 'company' | 'stage' | 'applied_date' | 'follow_up_date' | 'ctc_lpa';

interface ApplicationPipelinePanelProps {
  planId: string;
  applications: ApplicationRecord[];
}

export function ApplicationPipelinePanel({
  planId,
  applications,
}: ApplicationPipelinePanelProps) {
  const pushToast = useUiStore((s) => s.pushToast);

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  // Form fields
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('Bengaluru / Remote');
  const [jobUrl, setJobUrl] = useState('');
  const [stage, setStage] = useState<ApplicationStage>('applied');
  const [appliedDate, setAppliedDate] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [referralContact, setReferralContact] = useState('');
  const [referralHistory, setReferralHistory] = useState('');
  const [ctcLpa, setCtcLpa] = useState('');
  const [baseLpa, setBaseLpa] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Table sort state
  const [sortKey, setSortKey] = useState<SortKey>('applied_date');
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('descending');

  const companyInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingId(null);
    setCompany('');
    setRole('');
    setLocation('Bengaluru / Remote');
    setJobUrl('');
    setStage('applied');
    setAppliedDate('');
    setFollowUpDate('');
    setReferralContact('');
    setReferralHistory('');
    setCtcLpa('');
    setBaseLpa('');
    setNotes('');
    setFormError(null);
  };

  const openEdit = (app: ApplicationRecord) => {
    setEditingId(app.id ?? null);
    setCompany(app.company);
    setRole(app.role);
    setLocation(app.location);
    setJobUrl(app.job_url ?? '');
    setStage(app.stage);
    setAppliedDate(app.applied_date ?? '');
    setFollowUpDate(app.follow_up_date ?? '');
    setReferralContact(app.referral_contact);
    setReferralHistory(app.referral_history);
    setCtcLpa(app.ctc_lpa !== null ? String(app.ctc_lpa) : '');
    setBaseLpa(app.base_lpa !== null ? String(app.base_lpa) : '');
    setNotes(app.notes);
    setFormError(null);
    setShowForm(true);
  };

  const duplicateIds = useMemo(() => {
    const seen = new Map<string, number>();
    const dupes = new Set<number>();
    for (const app of applications) {
      if (app.stage === 'draft' || app.id === undefined) continue;
      const k = normalizeApplicationKey(app);
      if (seen.has(k)) {
        dupes.add(app.id);
      } else {
        seen.set(k, app.id);
      }
    }
    return dupes;
  }, [applications]);

  const handleMoveStage = async (app: ApplicationRecord, nextStage: ApplicationStage) => {
    if (app.id === undefined || app.stage === nextStage) return;
    await updateApplication(app.id, { stage: nextStage });
    const msg = `Moved ${app.company} (${app.role}) to ${STAGE_META[nextStage].label}.`;
    setStatusMessage(msg);
    pushToast({ title: msg, tone: 'success' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!company.trim()) {
      setFormError('Company name is required.');
      companyInputRef.current?.focus();
      return;
    }
    if (!role.trim()) {
      setFormError('Role title is required.');
      return;
    }

    const parsedCtc = ctcLpa.trim() ? Number(ctcLpa.trim()) : null;
    const parsedBase = baseLpa.trim() ? Number(baseLpa.trim()) : null;

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await updateApplication(editingId, {
          company,
          role,
          location,
          job_url: jobUrl || null,
          stage,
          applied_date: appliedDate || null,
          follow_up_date: followUpDate || null,
          referral_contact: referralContact,
          referral_history: referralHistory,
          ctc_lpa: parsedCtc,
          base_lpa: parsedBase,
          notes,
        });
        setStatusMessage(`Updated ${company.trim()} application.`);
        pushToast({ title: `Updated ${company.trim()}`, tone: 'success' });
      } else {
        await createApplication({
          planId,
          company,
          role,
          location,
          jobUrl: jobUrl || null,
          stage,
          appliedDate: appliedDate || null,
          followUpDate: followUpDate || null,
          referralContact,
          referralHistory,
          ctcLpa: parsedCtc,
          baseLpa: parsedBase,
          notes,
        });
        setStatusMessage(`Added ${company.trim()} (${STAGE_META[stage].label}).`);
        pushToast({ title: `Logged ${company.trim()}`, tone: 'success' });
      }
      resetForm();
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save application.');
    } finally {
      setSubmitting(false);
    }
  };

  const sortedRows = useMemo(() => {
    const copy = [...applications];
    const factor = sortDir === 'ascending' ? 1 : -1;
    copy.sort((a, b) => {
      if (sortKey === 'ctc_lpa') {
        return factor * ((a.ctc_lpa ?? -1) - (b.ctc_lpa ?? -1));
      }
      const va =
        sortKey === 'company'
          ? a.company
          : sortKey === 'stage'
            ? STAGE_META[a.stage].label
            : sortKey === 'applied_date'
              ? (a.applied_date ?? '')
              : (a.follow_up_date ?? '');
      const vb =
        sortKey === 'company'
          ? b.company
          : sortKey === 'stage'
            ? STAGE_META[b.stage].label
            : sortKey === 'applied_date'
              ? (b.applied_date ?? '')
              : (b.follow_up_date ?? '');
      return factor * COLLATOR.compare(va, vb);
    });
    return copy;
  }, [applications, sortDir, sortKey]);

  const handleSortClick = (key: SortKey, label: string) => {
    const nextDir =
      sortKey === key && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortKey(key);
    setSortDir(nextDir);
    setStatusMessage(`Sorted by ${label}, ${nextDir}, ${applications.length} rows`);
  };

  return (
    <div className="space-y-4">
      <div className="visually-hidden" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            aria-pressed={viewMode === 'kanban'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'kanban'
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade)]/15 text-[var(--accent-jade)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'table'
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade)]/15 text-[var(--accent-jade)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <Table2 aria-hidden="true" className="h-3.5 w-3.5" />
            Sortable List ({applications.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
              setShowForm(false);
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-slate-950 hover:brightness-110"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          {showForm ? 'Close Form' : 'Log Application'}
        </button>
      </div>

      {/* Add / Edit Application Form */}
      {showForm ? (
        <form
          onSubmit={handleSubmit}
          aria-labelledby="app-form-title"
          className="space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
        >
          <h2 id="app-form-title" className="text-sm font-bold text-[var(--text-primary)]">
            {editingId !== null ? 'Edit Application' : 'New Job Application'}
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="app-company" className="block text-xs font-semibold text-[var(--text-primary)]">
                Company <span aria-hidden="true">*</span>
              </label>
              <input
                ref={companyInputRef}
                id="app-company"
                name="company"
                type="text"
                required
                aria-invalid={formError?.includes('Company') ? 'true' : 'false'}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Razorpay"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-role" className="block text-xs font-semibold text-[var(--text-primary)]">
                Role <span aria-hidden="true">*</span>
              </label>
              <input
                id="app-role"
                name="role"
                type="text"
                required
                aria-invalid={formError?.includes('Role') ? 'true' : 'false'}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="SDE I / Backend Engineer"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-stage" className="block text-xs font-semibold text-[var(--text-primary)]">
                Pipeline Stage
              </label>
              <select
                id="app-stage"
                name="stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as ApplicationStage)}
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {APPLICATION_STAGE_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {STAGE_META[st].label}
                    {st === 'draft' ? ' (not counted toward 300)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label htmlFor="app-location" className="block text-xs font-semibold text-[var(--text-primary)]">
                Location
              </label>
              <input
                id="app-location"
                name="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-url" className="block text-xs font-semibold text-[var(--text-primary)]">
                Job Posting URL (https://)
              </label>
              <input
                id="app-url"
                name="jobUrl"
                type="url"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                spellCheck={false}
                autoCapitalize="none"
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-date" className="block text-xs font-semibold text-[var(--text-primary)]">
                Applied Date
              </label>
              <input
                id="app-date"
                name="appliedDate"
                type="date"
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-followup" className="block text-xs font-semibold text-[var(--text-primary)]">
                Follow-up Date
              </label>
              <input
                id="app-followup"
                name="followUpDate"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label htmlFor="app-ref-contact" className="block text-xs font-semibold text-[var(--text-primary)]">
                Referral Contact
              </label>
              <input
                id="app-ref-contact"
                name="referralContact"
                type="text"
                value={referralContact}
                onChange={(e) => setReferralContact(e.target.value)}
                placeholder="Name / LinkedIn handle"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-ref-history" className="block text-xs font-semibold text-[var(--text-primary)]">
                Referral / Outreach History
              </label>
              <input
                id="app-ref-history"
                name="referralHistory"
                type="text"
                value={referralHistory}
                onChange={(e) => setReferralHistory(e.target.value)}
                placeholder="Cold DM sent / Referred"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-ctc" className="block text-xs font-semibold text-[var(--text-primary)]">
                Offer CTC (LPA)
              </label>
              <input
                id="app-ctc"
                name="ctcLpa"
                type="text"
                inputMode="decimal"
                value={ctcLpa}
                onChange={(e) => setCtcLpa(e.target.value)}
                placeholder="e.g. 12.5"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="app-base" className="block text-xs font-semibold text-[var(--text-primary)]">
                Base Salary (LPA)
              </label>
              <input
                id="app-base"
                name="baseLpa"
                type="text"
                inputMode="decimal"
                value={baseLpa}
                onChange={(e) => setBaseLpa(e.target.value)}
                placeholder="e.g. 10.5"
                className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="app-notes" className="block text-xs font-semibold text-[var(--text-primary)]">
              Interview / Application Notes
            </label>
            <textarea
              id="app-notes"
              name="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          {formError ? (
            <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {formError}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[var(--accent-jade)] px-4 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId !== null ? 'Update Application' : 'Save Application'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div
          className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7"
          role="region"
          aria-label="Application pipeline Kanban board"
        >
          {APPLICATION_STAGE_ORDER.map((colStage) => {
            const items = applications.filter((a) => a.stage === colStage);
            const meta = STAGE_META[colStage];
            return (
              <section
                key={colStage}
                aria-label={`${meta.label} column (${items.length})`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={async (e) => {
                  e.preventDefault();
                  const droppedId = Number(e.dataTransfer.getData('text/plain') || draggingId);
                  setDraggingId(null);
                  const found = applications.find((a) => a.id === droppedId);
                  if (found) await handleMoveStage(found, colStage);
                }}
                className="flex min-h-[240px] min-w-[210px] flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
              >
                <header className="mb-2.5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <div>
                    <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${meta.badge}`}>
                      {meta.label}
                    </span>
                    {colStage === 'draft' ? (
                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                        Not in 300 target
                      </p>
                    ) : null}
                  </div>
                  <span className="font-mono text-xs text-[var(--text-muted)]">{items.length}</span>
                </header>

                <ul className="flex-1 space-y-2">
                  {items.map((app) => {
                    const isDupe = app.id !== undefined && duplicateIds.has(app.id);
                    return (
                      <li
                        key={app.id}
                        draggable={app.id !== undefined}
                        onDragStart={(e) => {
                          if (app.id !== undefined) {
                            setDraggingId(app.id);
                            e.dataTransfer.setData('text/plain', String(app.id));
                            e.dataTransfer.effectAllowed = 'move';
                          }
                        }}
                        onDragEnd={() => setDraggingId(null)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                              {app.company}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-secondary)]">
                              {app.role}
                            </p>
                          </div>
                          <span
                            aria-hidden="true"
                            title="Drag card to another stage column"
                            style={{
                              cursor: 'grab',
                              touchAction: 'none',
                              WebkitUserSelect: 'none',
                              userSelect: 'none',
                            }}
                            className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {app.applied_date ? <span>{app.applied_date}</span> : <span>Draft</span>}
                          {app.ctc_lpa !== null ? (
                            <span className="rounded bg-emerald-500/15 px-1 text-emerald-300">
                              ₹{app.ctc_lpa} LPA
                            </span>
                          ) : null}
                          {isDupe ? (
                            <span className="rounded bg-amber-500/15 px-1 text-amber-300">
                              Duplicate
                            </span>
                          ) : null}
                        </div>

                        {/* Keyboard accessible stage move & quick actions */}
                        <div className="mt-2 flex items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                          <label className="visually-hidden" htmlFor={`move-stage-${app.id}`}>
                            Move {app.company} stage
                          </label>
                          <select
                            id={`move-stage-${app.id}`}
                            value={app.stage}
                            onChange={(e) =>
                              void handleMoveStage(app, e.target.value as ApplicationStage)
                            }
                            className="min-w-0 flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-1 text-[11px] text-[var(--text-primary)]"
                          >
                            {APPLICATION_STAGE_ORDER.map((s) => (
                              <option key={s} value={s}>
                                {STAGE_META[s].label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => openEdit(app)}
                            className="rounded border border-[var(--border-subtle)] px-1.5 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                          >
                            Edit
                          </button>
                          {app.id !== undefined ? (
                            <button
                              type="button"
                              aria-label={`Delete ${app.company}`}
                              onClick={() => void deleteApplication(app.id!)}
                              className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400"
                            >
                              <Trash2 aria-hidden="true" className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        /* Sortable Accessible Table View */
        <div
          role="region"
          aria-labelledby="apps-table-caption"
          tabIndex={0}
          className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <caption id="apps-table-caption" className="px-4 py-2 text-left text-xs text-[var(--text-muted)]">
              Logged job applications ({applications.length} total)
            </caption>
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
              <tr>
                {(
                  [
                    ['company', 'Company & Role'],
                    ['stage', 'Stage'],
                    ['applied_date', 'Applied Date'],
                    ['follow_up_date', 'Follow-up'],
                    ['ctc_lpa', 'Offer CTC'],
                  ] as const
                ).map(([key, label]) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={sortKey === key ? sortDir : undefined}
                    className="p-0 font-semibold"
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSortClick(key, label)}
                      className="flex min-h-[36px] w-full items-center gap-1.5 px-3 py-2 text-left hover:bg-[var(--bg-elevated)]"
                    >
                      <span>{label}</span>
                      {sortKey === key ? (
                        sortDir === 'ascending' ? (
                          <ArrowUp aria-hidden="true" className="h-3 w-3" />
                        ) : (
                          <ArrowDown aria-hidden="true" className="h-3 w-3" />
                        )
                      ) : null}
                    </button>
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 font-semibold">
                  Referral & Links
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-[var(--text-muted)]">
                    No applications logged yet. Click &quot;Log Application&quot; to add your first entry.
                  </td>
                </tr>
              ) : (
                sortedRows.map((app) => (
                  <tr key={app.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[var(--text-primary)]">{app.company}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{app.role}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${STAGE_META[app.stage].badge}`}>
                        {STAGE_META[app.stage].label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono">{app.applied_date ?? '—'}</td>
                    <td className="px-3 py-2.5 font-mono">{app.follow_up_date ?? '—'}</td>
                    <td className="px-3 py-2.5 font-mono">
                      {app.ctc_lpa !== null ? `₹${app.ctc_lpa} LPA` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                      <div>{app.referral_contact || '—'}</div>
                      {app.job_url ? (
                        <a
                          href={app.job_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-jade)] hover:underline"
                        >
                          Posting <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </a>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(app)}
                          className="text-xs font-medium text-[var(--accent-jade)] hover:underline"
                        >
                          Edit
                        </button>
                        {app.id !== undefined ? (
                          <button
                            type="button"
                            onClick={() => void deleteApplication(app.id!)}
                            className="text-xs text-rose-400 hover:underline"
                          >
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
