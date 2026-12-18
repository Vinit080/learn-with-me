import { learnerStorageKey } from '@/db/learners';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Play,
  Square,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CodeEditor } from '@/components/ui/CodeEditor';
import { getDsaGuidanceForTask } from '@/content/lessons/dsaGuidance';
import { recordPracticeAttempt } from '@/db/repositories/practiceRepository';
import { isSafeHttpsUrl } from '@/domain/schemas/workbook';
import type { AttemptRecord } from '@/domain/types/app';
import type { PlanTask, TaskProgressRecord } from '@/domain/types/plan';
import { useUiStore } from '@/stores/uiStore';

const DEFAULT_JAVA_TEMPLATE = (taskTitle: string) => `// ${taskTitle}
import java.util.*;

public class Solution {
    public static void main(String[] args) {
        // Implement & trace edge cases here
    }
}
`;

const DEFAULT_JS_DRYRUN = (taskTitle: string) => `// Interactive JS Dry-Run for: ${taskTitle}
// Press "Run JS Dry-Run" (or Ctrl+Enter) to execute tests right in browser!

function solve(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}

console.log('Sample run:', JSON.stringify(solve([2, 7, 11, 15], 9)));
`;

interface ScratchTabs {
  solution: string;
  dryrun: string;
  scratch: string;
  notes: string;
}

interface DsaWorkspaceProps {
  planId: string;
  task: PlanTask;
  progress: TaskProgressRecord | undefined;
  attempts: AttemptRecord[];
  revisionOffsets: number[];
}

export function DsaWorkspace({
  planId,
  task,
  progress,
  attempts,
  revisionOffsets,
}: DsaWorkspaceProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const guidance = getDsaGuidanceForTask(task.task_id, task.node_id);
  const storageKey = learnerStorageKey(`ascend:dsa-tabs:${planId}:${task.task_id}`);

  const [tabs, setTabs] = useState<ScratchTabs>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ScratchTabs>;
        return {
          solution: parsed.solution ?? DEFAULT_JAVA_TEMPLATE(task.title),
          dryrun: parsed.dryrun ?? DEFAULT_JS_DRYRUN(task.title),
          scratch: parsed.scratch ?? '// Scratchpad for dry runs & complexity notes\n',
          notes: parsed.notes ?? '',
        };
      }
    } catch {
      // ignore
    }
    return {
      solution: DEFAULT_JAVA_TEMPLATE(task.title),
      dryrun: DEFAULT_JS_DRYRUN(task.title),
      scratch: '// Scratchpad for dry runs & complexity notes\n',
      notes: '',
    };
  });
  const [activeTab, setActiveTab] = useState<'solution' | 'dryrun' | 'scratch' | 'notes'>('solution');
  const [dryRunOutput, setDryRunOutput] = useState<string[]>([]);
  const [dryRunError, setDryRunError] = useState<string | null>(null);
  const [usePlainEditor, setUsePlainEditor] = useState(false);
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [showPattern, setShowPattern] = useState(false);
  const [copied, setCopied] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [evidenceUrlOverride, setEvidenceUrl] = useState<string | null>(null);
  const evidenceUrl = evidenceUrlOverride ?? progress?.evidence_url ?? '';

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const updateTabContent = (key: keyof ScratchTabs, val: string) => {
    const next = { ...tabs, [key]: val };
    setTabs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tabs[activeTab]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast({ title: 'Clipboard blocked', tone: 'warning' });
    }
  };

  const handleDownloadJava = () => {
    const blob = new Blob([tabs.solution], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${task.task_id}-Solution.java`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunJsDryRun = () => {
    setDryRunError(null);
    const logs: string[] = [];
    const customConsole = {
      log: (...args: unknown[]) => {
        logs.push(
          args
            .map((a) => (typeof a === 'string' ? a : JSON.stringify(a)))
            .join(' '),
        );
      },
    };
    try {
      const runner = new Function('console', tabs.dryrun) as (c: typeof customConsole) => void;
      runner(customConsole);
      setDryRunOutput(logs.length > 0 ? logs : ['Executed cleanly (0 console.log lines).']);
    } catch (err) {
      setDryRunError(err instanceof Error ? err.message : 'Execution error');
      setDryRunOutput(logs);
    }
  };

  const handleLogOutcome = async (outcome: AttemptRecord['outcome']) => {
    const cleanUrl = evidenceUrl.trim();
    if (cleanUrl && !isSafeHttpsUrl(cleanUrl)) {
      pushToast({
        title: 'Invalid evidence URL',
        description: 'Evidence URL must start with https:// or be left blank.',
        tone: 'error',
      });
      return;
    }

    await recordPracticeAttempt({
      planId,
      taskId: task.task_id,
      outcome,
      durationSeconds: Math.max(1, elapsedSec),
      codeLanguage: 'java',
      codeSnapshot: tabs.solution,
      notes: tabs.notes,
      evidenceUrl: cleanUrl || null,
      revisionOffsets,
    });
    setTimerRunning(false);
    pushToast({
      title: `Recorded: ${outcome.replaceAll('_', ' ')}`,
      description: 'Self-reported attempt saved locally (not a live judge execution).',
      tone: 'success',
    });
  };

  const statusLabel = progress?.status ?? 'not_started';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Problem Reader */}
      <section
        aria-label="Problem brief and progressive hints"
        className="space-y-4 lg:col-span-5"
      >
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-jade)]">
              {task.task_id} · {task.difficulty}
            </span>
            <span className="rounded-full border border-[var(--border-strong)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)]">
              Status: {statusLabel.replaceAll('_', ' ')}
            </span>
          </div>

          <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)]">{task.title}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--text-primary)]">{task.instructions}</p>

          <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-muted)]">
            <strong className="text-[var(--text-primary)]">Completion Criteria:</strong>{' '}
            {task.completion_criteria}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {task.practice_url ? (
              <a
                href={task.practice_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)] no-underline"
              >
                Open on LeetCode
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <Link
              to={`/learn?lesson=${encodeURIComponent(task.node_id)}`}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] no-underline"
            >
              Concept Lesson ({task.node_id})
            </Link>
          </div>
        </div>

        {/* Progressive Hints (Hidden by default before attempt) */}
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Progressive Hints (Hidden by Default)
            </h3>
            <button
              type="button"
              onClick={() => setShowPattern((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-jade)]"
            >
              {showPattern ? <EyeOff aria-hidden="true" className="h-3.5 w-3.5" /> : <Eye aria-hidden="true" className="h-3.5 w-3.5" />}
              {showPattern ? 'Hide Pattern & Complexity' : 'Reveal Pattern & Edge Cases'}
            </button>
          </div>

          {showPattern ? (
            <div className="mt-3 space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
              <p>
                <strong className="text-[var(--accent-jade)]">Pattern:</strong>{' '}
                {guidance.patternHint}
              </p>
              <p>
                <strong className="text-[var(--accent-jade)]">Target Complexity:</strong>{' '}
                {guidance.targetComplexity}
              </p>
              <ul className="list-disc pl-4 text-[var(--text-muted)]">
                {guidance.edgeCases.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-3 space-y-2">
            {guidance.hints.slice(0, hintsRevealed).map((h, i) => (
              <p
                key={h}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)]"
              >
                <strong className="font-mono text-[var(--accent-amber-text)]">Hint {i + 1}:</strong>{' '}
                {h}
              </p>
            ))}
            {hintsRevealed < 3 ? (
              <button
                type="button"
                onClick={() => setHintsRevealed((n) => Math.min(3, n + 1))}
                className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Reveal Hint {hintsRevealed + 1} of 3
              </button>
            ) : null}
          </div>
        </div>

        {/* Attempt History */}
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Attempt Log ({attempts.length})
          </h3>
          {attempts.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No attempts logged yet. GitHub Pages cannot run Java natively—write in the Java
              editor, verify on LeetCode/local JDK, and log your honest result below.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {attempts.slice(-5).reverse().map((a) => (
                <li key={a.id ?? a.created_at} className="font-mono text-[var(--text-muted)]">
                  #{a.attempt_no} · {a.attempt_date} · {a.outcome.replaceAll('_', ' ')} (
                  {Math.round(a.duration_seconds / 60)}m)
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Right Java Editor & Self-Report Controls */}
      <section aria-label="Java workspace editor" className="space-y-4 lg:col-span-7">
        <div className="card-surface overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5">
            <div role="tablist" aria-label="Workspace scratchpad tabs" className="flex gap-1.5">
              {(
                [
                  { id: 'solution', label: 'Solution.java' },
                  { id: 'dryrun', label: 'JS Dry-Run' },
                  { id: 'scratch', label: 'Scratchpad' },
                  { id: 'notes', label: 'Mistake Notes' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold ${
                    activeTab === t.id
                      ? 'bg-[var(--accent-jade)] text-[var(--accent-jade-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[var(--accent-jade)]">
                {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                {String(elapsedSec % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)]"
              >
                {timerRunning ? <Square aria-hidden="true" className="h-3 w-3" /> : <Play aria-hidden="true" className="h-3 w-3" />}
                {timerRunning ? 'Pause' : 'Timer'}
              </button>
              <button
                type="button"
                onClick={() => setUsePlainEditor((v) => !v)}
                className="rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-muted)]"
              >
                {usePlainEditor ? 'Rich Editor' : 'Plain'}
              </button>
              {activeTab === 'dryrun' ? (
                <button
                  type="button"
                  onClick={handleRunJsDryRun}
                  className="inline-flex items-center gap-1 rounded bg-[var(--accent-jade)] px-2.5 py-1 text-[11px] font-semibold text-slate-950"
                >
                  <Play aria-hidden="true" className="h-3 w-3" />
                  Run JS
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
              >
                {copied ? <Check aria-hidden="true" className="h-3 w-3 text-[var(--accent-jade)]" /> : <Copy aria-hidden="true" className="h-3 w-3" />}
                Copy
              </button>
              <button
                type="button"
                onClick={handleDownloadJava}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-primary)]"
              >
                <Download aria-hidden="true" className="h-3 w-3" />
                .java
              </button>
            </div>
          </div>

          <div className="h-[360px] w-full bg-[var(--bg-canvas)]">
            {usePlainEditor || activeTab === 'notes' ? (
              <textarea
                aria-label={`${activeTab} editor`}
                value={tabs[activeTab]}
                onChange={(e) => updateTabContent(activeTab, e.target.value)}
                className="h-full w-full resize-none bg-transparent p-4 font-mono text-xs leading-5 text-[var(--text-primary)] focus:outline-none"
              />
            ) : (
              <CodeEditor
                key={activeTab}
                value={tabs[activeTab]}
                onChange={(val) => updateTabContent(activeTab, val)}
                language={activeTab === 'dryrun' ? 'javascript' : 'java'}
                ariaLabel={`${activeTab} code editor`}
                onRunShortcut={activeTab === 'dryrun' ? handleRunJsDryRun : undefined}
              />
            )}
          </div>
          {activeTab === 'dryrun' && (dryRunOutput.length > 0 || dryRunError) ? (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-xs">
              {dryRunError ? (
                <p className="text-[var(--accent-danger)]">Error: {dryRunError}</p>
              ) : null}
              {dryRunOutput.map((line, i) => (
                <p key={i} className="text-[var(--accent-jade)]">
                  &gt; {line}
                </p>
              ))}
            </div>
          ) : null}
        </div>

        {/* Self-Reported Outcome & Evidence URL */}
        <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Code2 aria-hidden="true" className="h-4 w-4 text-[var(--accent-amber-text)]" />
            Self-reported recording (Ascend does not fake Java judge execution on static hosting).
          </p>

          <div className="mt-3">
            <label htmlFor="dsa-evidence-url" className="block text-xs font-medium text-[var(--text-muted)]">
              Optional submission / commit URL (https://)
            </label>
            <input
              id="dsa-evidence-url"
              type="url"
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              placeholder="https://leetcode.com/submissions/detail/..."
              className="mt-1 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleLogOutcome('attempted')}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              Save Attempted
            </button>
            <button
              type="button"
              onClick={() => void handleLogOutcome('solved_with_help')}
              className="rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-amber-text)]"
            >
              Solved with Help
            </button>
            <button
              type="button"
              onClick={() => void handleLogOutcome('solved_independently')}
              className="rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-jade-fg)]"
            >
              Solved Independently
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
