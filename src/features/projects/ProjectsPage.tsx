import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderGit2,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { saveProjectEvidence, saveProjectLogNote } from '@/db/repositories/careerRepository';
import type { NoteRecord, ProjectEvidenceRecord } from '@/domain/types/app';
import type { PlanTask, TaskProgressRecord } from '@/domain/types/plan';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import {
  ProjectArchitectureDiagram,
  type ProjectKey,
} from '@/features/projects/ProjectArchitectureDiagram';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { getLessonById } from '@/services/lessons/lessonRegistry';
import { useUiStore } from '@/stores/uiStore';

interface ProjectMeta {
  key: ProjectKey;
  name: string;
  shortName: string;
  taskIds: string[];
  summary: string;
}

const PROJECTS: ProjectMeta[] = [
  {
    key: 'eop',
    name: 'Enterprise Operations Platform (EOP)',
    shortName: 'EOP (P01–P10)',
    taskIds: ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09', 'P10'],
    summary:
      'Flagship multi-tenant operations SaaS: auth, RBAC, projects/tasks/tickets, audit trail, Redis/BullMQ jobs, tests, Docker CI, and staging benchmark.',
  },
  {
    key: 'heimdall',
    name: 'Heimdall Event Alerting Engine',
    shortName: 'Heimdall (P11–P12)',
    taskIds: ['P11', 'P12'],
    summary:
      'Real-time event ingestion with Zod validation, bounded Redis Stream buffer, SSE stream, and fingerprint cooldown deduplication.',
  },
  {
    key: 'repotracker',
    name: 'RepoTracker GitHub Sync Service',
    shortName: 'RepoTracker (P13–P14)',
    taskIds: ['P13', 'P14'],
    summary:
      'Encrypted OAuth token handling, HMAC webhook signature check, ETag conditional sync, and clean onboarding release.',
  },
  {
    key: 'portfolio',
    name: 'Portfolio Polish & Interview Readiness',
    shortName: 'Portfolio (P15–P16)',
    taskIds: ['P15', 'P16'],
    summary:
      'Standardized READMEs across all 3 GitHub repos, measured benchmark proof only, and mock-driven stabilization.',
  },
];

function isDone(status: TaskProgressRecord['status'] | undefined): boolean {
  return status === 'completed' || status === 'revised' || status === 'solved_independently';
}

interface MilestoneFormProps {
  planId: string;
  task: PlanTask;
  progress: TaskProgressRecord | undefined;
  evidence: ProjectEvidenceRecord | undefined;
  revisionOffsets: number[];
}

function MilestoneEvidenceForm({
  planId,
  task,
  progress,
  evidence,
  revisionOffsets,
}: MilestoneFormProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const authored = getLessonById(task.task_id);
  const acceptanceTests = authored?.milestoneSpec?.acceptanceTests ?? [
    'Passing test suite verified locally or in CI.',
  ];
  const steps = authored?.milestoneSpec?.steps ?? [task.instructions];

  const [githubUrl, setGithubUrl] = useState(evidence?.github_url ?? progress?.evidence_url ?? '');
  const [testResults, setTestResults] = useState(evidence?.test_results ?? '');
  const [benchmarkNotes, setBenchmarkNotes] = useState(evidence?.benchmark_notes ?? '');
  const [hoursLogged, setHoursLogged] = useState(
    evidence ? String(evidence.hours_logged) : '0',
  );
  const [blockers, setBlockers] = useState(evidence?.blockers ?? '');
  const [userAffirmed, setUserAffirmed] = useState(
    evidence?.user_affirmed ?? progress?.status === 'completed',
  );
  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsedHours = Number(hoursLogged.trim() || '0');
    if (!Number.isFinite(parsedHours) || parsedHours < 0) {
      setErrorMsg('Hours logged must be a non-negative number.');
      return;
    }
    setSaving(true);
    try {
      await saveProjectEvidence({
        planId,
        taskId: task.task_id,
        nodeId: task.node_id,
        githubUrl,
        testResults,
        benchmarkNotes,
        hoursLogged: parsedHours,
        blockers,
        userAffirmed,
        revisionOffsets,
      });
      pushToast({
        title: userAffirmed
          ? `${task.task_id} affirmed & completed`
          : `${task.task_id} evidence saved`,
        tone: 'success',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save milestone evidence.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
      aria-labelledby="milestone-form-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <span className="font-mono text-xs text-[var(--accent-jade)]">
            {task.task_id} · Scheduled {task.scheduled_date} · Due {task.due_date}
          </span>
          <h2 id="milestone-form-heading" className="mt-1 text-lg font-bold text-[var(--text-primary)]">
            {task.title}
          </h2>
        </div>
        <Link
          to={`/learn?lesson=${encodeURIComponent(task.task_id)}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <FileText aria-hidden="true" className="h-3.5 w-3.5" />
          Open Full Milestone Guide
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Build Steps
          </h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs text-[var(--text-secondary)]">
            {steps.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ol>
        </div>

        <fieldset className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Acceptance Checklist
          </legend>
          <div className="mt-1 space-y-2">
            {acceptanceTests.map((acc, idx) => (
              <label key={idx} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={Boolean(checkedCriteria[idx])}
                  onChange={(ev) =>
                    setCheckedCriteria((prev) => ({ ...prev, [idx]: ev.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[var(--accent-jade)]"
                />
                <span>{acc}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="proj-github-url"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            GitHub Repo / PR / Commit URL (https://)
          </label>
          <input
            id="proj-github-url"
            name="githubUrl"
            type="url"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/Vinit080/..."
            spellCheck={false}
            autoCapitalize="none"
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
          {githubUrl && /^https:\/\//i.test(githubUrl.trim()) ? (
            <a
              href={githubUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--accent-jade)] hover:underline"
            >
              Verify repo link <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </a>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="proj-hours-logged"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Actual Hours Logged on Milestone
          </label>
          <input
            id="proj-hours-logged"
            name="hoursLogged"
            type="text"
            inputMode="decimal"
            value={hoursLogged}
            onChange={(e) => setHoursLogged(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="proj-test-results"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Verified Test Results (observed counts & status)
          </label>
          <textarea
            id="proj-test-results"
            name="testResults"
            rows={3}
            value={testResults}
            onChange={(e) => setTestResults(e.target.value)}
            placeholder="e.g. vitest: 24/24 passed; supertest RBAC integration: 8/8 passed"
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="proj-benchmarks"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Measured Benchmarks Only (leave blank if unmeasured)
          </label>
          <textarea
            id="proj-benchmarks"
            name="benchmarkNotes"
            rows={3}
            value={benchmarkNotes}
            onChange={(e) => setBenchmarkNotes(e.target.value)}
            placeholder="Only record real EXPLAIN ANALYZE or k6 measurements from actual runs."
            className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="proj-blockers"
          className="block text-xs font-semibold text-[var(--text-primary)]"
        >
          Current Blockers / Open Follow-ups
        </label>
        <input
          id="proj-blockers"
          name="blockers"
          type="text"
          value={blockers}
          onChange={(e) => setBlockers(e.target.value)}
          placeholder="Optional blockers or review notes"
          className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3">
        <label className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={userAffirmed}
            onChange={(e) => setUserAffirmed(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[var(--accent-jade)]"
          />
          <span>
            <strong className="font-semibold">Explicit Milestone Affirmation:</strong> I affirm the
            tests and evidence above ran and passed cleanly (marks {task.task_id} completed).
          </span>
        </label>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
        >
          <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {evidence?.updated_at
            ? `Last saved: ${evidence.updated_at.slice(0, 10)}`
            : 'No saved evidence yet'}
        </span>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
        >
          <Save aria-hidden="true" className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Milestone Evidence'}
        </button>
      </div>
    </form>
  );
}

interface ProjectLogEditorProps {
  planId: string;
  projectKey: ProjectKey;
  logType: 'decisions' | 'issues' | 'tests';
  existingNote: NoteRecord | undefined;
}

function ProjectLogEditor({
  planId,
  projectKey,
  logType,
  existingNote,
}: ProjectLogEditorProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const labels = {
    decisions: 'Architecture Decision Records (ADR)',
    issues: 'Known Issues & Debugging Log',
    tests: 'End-to-End & Load Testing Log',
  };
  const placeholders = {
    decisions: '## ADR-001: Multi-tenant isolation\n- Context:\n- Decision:\n- Trade-off:',
    issues: '## Issue #1\n- Symptom:\n- Root Cause:\n- Fix & Regression Test:',
    tests: '## Test Run Log\n- Unit/Integration suite:\n- Measured p95 latency (real run only):',
  };

  const [markdown, setMarkdown] = useState(existingNote?.markdown ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProjectLogNote({
        planId,
        projectId: projectKey,
        logType,
        title: `${projectKey.toUpperCase()} — ${labels[logType]}`,
        markdown,
      });
      pushToast({ title: `${labels[logType]} saved`, tone: 'success' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-3">
      <label htmlFor="project-log-textarea" className="block text-xs font-semibold text-[var(--text-primary)]">
        {labels[logType]}
      </label>
      <textarea
        id="project-log-textarea"
        rows={6}
        value={markdown}
        onChange={(e) => setMarkdown(e.target.value)}
        placeholder={placeholders[logType]}
        className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]"
      />
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {existingNote?.updated_at ? `Updated ${existingNote.updated_at.slice(0, 10)}` : 'Empty log'}
        </span>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <Save aria-hidden="true" className="h-3.5 w-3.5" />
          Save Log
        </button>
      </div>
    </form>
  );
}

export function ProjectsPage() {
  const { activePlan, tasks } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);

  const [params] = useSearchParams();
  const initialTask = params.get('task') ?? 'P01';
  const [selectedProjectKey, setSelectedProjectKey] = useState<ProjectKey>(
    PROJECTS.find(p => p.taskIds.includes(initialTask))?.key ?? 'eop',
  );
  const [selectedTaskId, setSelectedTaskId] = useState(initialTask);
  const [activeLogTab, setActiveLogTab] = useState<'decisions' | 'issues' | 'tests'>('decisions');

  const milestoneTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.task_type === 'project_milestone')
        .sort((a, b) => a.task_id.localeCompare(b.task_id)),
    [tasks],
  );

  const activeProject = PROJECTS.find((p) => p.key === selectedProjectKey) ?? PROJECTS[0]!;

  const projectTasks = useMemo(
    () => milestoneTasks.filter((t) => activeProject.taskIds.includes(t.task_id)),
    [milestoneTasks, activeProject],
  );

  const activeTask =
    projectTasks.find((t) => t.task_id === selectedTaskId) ?? projectTasks[0] ?? milestoneTasks[0];

  const totalAffirmed = useMemo(
    () => milestoneTasks.filter((t) => isDone(workspace.progressMap.get(t.task_id)?.status)).length,
    [milestoneTasks, workspace.progressMap],
  );

  const totalLoggedHours = useMemo(
    () => workspace.evidenceList.reduce((acc, ev) => acc + (ev.hours_logged || 0), 0),
    [workspace.evidenceList],
  );

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Projects</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            EOP, Heimdall, RepoTracker milestones, acceptance criteria, and evidence logs.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Projects"
          areaDescription="Import your workbook to load milestone windows, acceptance criteria, and evidence checklists."
        />
      </div>
    );
  }

  const logScopeId = `project-log::${activeProject.key}::${activeLogTab}`;
  const currentLogNote = workspace.notes.find(
    (n) => n.scope_type === 'node' && n.scope_id === logScopeId,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Projects</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Portfolio execution tracker across EOP, Heimdall, and RepoTracker with explicit
            evidence affirmation.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-xs">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="text-[var(--text-muted)]">Affirmed: </span>
            <strong className="text-[var(--accent-jade)]">
              {totalAffirmed} / {milestoneTasks.length}
            </strong>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="text-[var(--text-muted)]">Hours logged: </span>
            <strong className="text-[var(--text-primary)]">{totalLoggedHours.toFixed(1)}h</strong>
          </div>
        </div>
      </header>

      <nav aria-label="Portfolio projects" className="flex flex-wrap gap-2">
        {PROJECTS.map((proj) => {
          const projTasks = milestoneTasks.filter((t) => proj.taskIds.includes(t.task_id));
          const doneCount = projTasks.filter((t) =>
            isDone(workspace.progressMap.get(t.task_id)?.status),
          ).length;
          const active = proj.key === activeProject.key;
          return (
            <button
              key={proj.key}
              type="button"
              onClick={() => {
                setSelectedProjectKey(proj.key);
                const first = milestoneTasks.find((t) => proj.taskIds.includes(t.task_id));
                if (first) setSelectedTaskId(first.task_id);
              }}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-[var(--accent-jade)] bg-[var(--accent-jade)]/15 text-[var(--accent-jade)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <FolderGit2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{proj.shortName}</span>
              <span className="font-mono text-[11px] opacity-80">
                {doneCount}/{projTasks.length}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-3">
        <p className="text-sm text-[var(--text-secondary)]">{activeProject.summary}</p>
        <ProjectArchitectureDiagram projectKey={activeProject.key} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section
          aria-label="Project milestones"
          className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
        >
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Imported Milestones ({projectTasks.length})
          </h2>
          <ul className="space-y-1.5">
            {projectTasks.map((t) => {
              const p = workspace.progressMap.get(t.task_id);
              const done = isDone(p?.status);
              const selected = activeTask?.task_id === t.task_id;
              return (
                <li key={t.task_id}>
                  <button
                    type="button"
                    onClick={() => setSelectedTaskId(t.task_id)}
                    aria-current={selected ? 'true' : undefined}
                    className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-[var(--accent-jade)] bg-[var(--accent-jade)]/10'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent-jade)]">
                        {t.task_id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          done
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-500/15 text-[var(--text-muted)]'
                        }`}
                      >
                        {done ? <CheckCircle2 aria-hidden="true" className="h-3 w-3" /> : null}
                        {done ? 'Affirmed' : 'Pending'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">{t.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {t.scheduled_date} → {t.due_date}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="space-y-6">
          {activeTask ? (
            <MilestoneEvidenceForm
              key={activeTask.task_id}
              planId={activePlan.plan_id}
              task={activeTask}
              progress={workspace.progressMap.get(activeTask.task_id)}
              evidence={workspace.evidenceMap.get(activeTask.task_id)}
              revisionOffsets={activePlan.revision_offsets_days}
            />
          ) : null}

          <section
            aria-label="Engineering decision and testing logs"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Engineering Logs — {activeProject.shortName}
              </h2>
              <div className="flex gap-1.5" role="tablist" aria-label="Log categories">
                {(
                  [
                    ['decisions', 'Decisions (ADR)'],
                    ['issues', 'Issue Log'],
                    ['tests', 'Testing Log'],
                  ] as const
                ).map(([tabId, label]) => (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={activeLogTab === tabId}
                    onClick={() => setActiveLogTab(tabId)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      activeLogTab === tabId
                        ? 'bg-[var(--accent-jade)] text-slate-950'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <ProjectLogEditor
              key={`${activeProject.key}:${activeLogTab}`}
              planId={activePlan.plan_id}
              projectKey={activeProject.key}
              logType={activeLogTab}
              existingNote={currentLogNote}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
