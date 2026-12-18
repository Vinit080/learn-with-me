import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  Layers,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  batchRescheduleTasks,
  rescheduleTaskDate,
  updateTaskProgressStatus,
} from '@/db/repositories/progressRepository';
import {
  buildCatchUpPlan,
  computeDerivedDayTargets,
  computeStudyStreak,
  getOverdueTasks,
  getSkippedTasks,
  getTasksForDate,
  isTaskDoneStatus,
} from '@/domain/calculations/planner';
import {
  compareIsoDates,
  diffIsoDatesInDays,
  formatCivilDateDisplay,
  getTodayKolkataIsoDate,
} from '@/domain/date';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { StudyTimerWidget } from '@/features/planner/StudyTimerWidget';
import { WeekCalendarView } from '@/features/planner/WeekCalendarView';
import { WeeklyReviewPanel } from '@/features/planner/WeeklyReviewPanel';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { useUiStore } from '@/stores/uiStore';

type TodayTab = 'daily' | 'week' | 'overdue' | 'review';

export function TodayPage() {
  const { loading, activePlan, days, tasks } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const pushToast = useUiStore((s) => s.pushToast);

  const [searchParams, setSearchParams] = useSearchParams();
  const todayIst = useMemo(() => getTodayKolkataIsoDate(), []);
  const paramDate = searchParams.get('date');
  const [manualDate, setManualDate] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TodayTab>('daily');
  const [catchUpPerDay, setCatchUpPerDay] = useState(2);

  const selectedDate = manualDate ?? paramDate ?? todayIst;

  const activeDay = useMemo(
    () => days.find((d) => d.date === selectedDate) ?? null,
    [days, selectedDate],
  );

  const { dailyTasks, activeMilestones } = useMemo(
    () => getTasksForDate(selectedDate, tasks, workspace.progressMap),
    [selectedDate, tasks, workspace.progressMap],
  );

  const derivedTargets = useMemo(() => {
    if (!activeDay) return null;
    return computeDerivedDayTargets(activeDay, tasks, workspace.progressMap);
  }, [activeDay, tasks, workspace.progressMap]);

  const overdueTasks = useMemo(
    () => getOverdueTasks(selectedDate, tasks, workspace.progressMap),
    [selectedDate, tasks, workspace.progressMap],
  );

  const skippedTasks = useMemo(
    () => getSkippedTasks(tasks, workspace.progressMap),
    [tasks, workspace.progressMap],
  );

  const upcomingReviews = useMemo(
    () =>
      workspace.reviews.filter((r) => {
        const effDue = r.snoozed_to_date ?? r.due_date;
        return r.status === 'pending' && compareIsoDates(effDue, selectedDate) <= 0;
      }),
    [workspace.reviews, selectedDate],
  );

  const sessionsForDay = useMemo(
    () => workspace.sessions.filter((s) => s.study_date === selectedDate),
    [workspace.sessions, selectedDate],
  );

  const streak = useMemo(
    () =>
      computeStudyStreak({
        days,
        sessions: workspace.sessions,
        progressList: workspace.progressList,
        upToDate: selectedDate,
      }),
    [days, workspace.sessions, workspace.progressList, selectedDate],
  );

  const catchUpPreview = useMemo(
    () => buildCatchUpPlan(overdueTasks, days, selectedDate, catchUpPerDay),
    [overdueTasks, days, selectedDate, catchUpPerDay],
  );

  const handleApplyCatchUp = async () => {
    if (!activePlan || catchUpPreview.length === 0) return;
    await batchRescheduleTasks(
      activePlan.plan_id,
      catchUpPreview.map((item) => ({
        taskId: item.task.task_id,
        targetDate: item.targetDate,
        reason: 'Catch-up mode redistribution (rest days preserved)',
      })),
    );
    pushToast({
      title: 'Catch-up schedule applied',
      description: `Rescheduled ${catchUpPreview.length} overdue task(s) across study days.`,
      tone: 'success',
    });
  };

  const handleClearAllSkipped = async () => {
    if (!activePlan) return;
    for (const t of skippedTasks) {
      await updateTaskProgressStatus({
        planId: activePlan.plan_id,
        taskId: t.task_id,
        status: 'not_started',
      });
    }
    pushToast({
      title: 'Skipped tasks restored',
      description: `Restored ${skippedTasks.length} skipped task(s) to Not Started.`,
      tone: 'info',
    });
  };

  if (loading || workspace.loading) {
    return (
      <div aria-busy="true" className="space-y-4">
        <div className="h-8 w-56 rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-40 rounded-xl bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Today</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Daily execution workspace · IST {formatCivilDateDisplay(todayIst)}
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Today"
          areaDescription="Once imported, Today shows your exact plan date, phase, week, daily time blocks, scheduled tasks, and persistent study timer."
        />
      </div>
    );
  }

  const isBeforePlan = compareIsoDates(selectedDate, activePlan.start_date) < 0;
  const isAfterPlan = compareIsoDates(selectedDate, activePlan.end_date) > 0;
  const daysRemaining = Math.max(0, diffIsoDatesInDays(selectedDate, activePlan.end_date));

  const tabs: Array<{ id: TodayTab; label: string }> = [
    { id: 'daily', label: 'Daily Plan' },
    { id: 'week', label: 'Week & Calendar' },
    { id: 'overdue', label: `Overdue & Catch-up (${overdueTasks.length})` },
    { id: 'review', label: 'Weekly Review' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Streak + Date Picker */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Today</h1>
            <span
              title="Streak counts days with logged study or completion; designated light_review rest days do not break streak."
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-jade)]/40 bg-[var(--accent-jade-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-jade)]"
            >
              <Flame aria-hidden="true" className="h-3.5 w-3.5" />
              {streak.currentStreak}d streak
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
            {activePlan.plan_title} · Civil Date: {selectedDate} (Asia/Kolkata) · Days remaining:{' '}
            {daysRemaining}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="today-date-picker" className="text-xs font-medium text-[var(--text-muted)]">
            Select date
          </label>
          <input
            id="today-date-picker"
            type="date"
            value={selectedDate}
            onChange={(e) => {
              const next = e.target.value || null;
              setManualDate(next);
              if (next) setSearchParams({ date: next });
            }}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
          />
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Today workspace views"
        className="flex gap-2 overflow-x-auto border-b border-[var(--border-subtle)] pb-1"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 px-3 py-2 text-xs font-semibold ${
                selected
                  ? 'border-b-2 border-[var(--accent-jade)] text-[var(--accent-jade)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'week' ? (
        <WeekCalendarView
          planId={activePlan.plan_id}
          days={days}
          tasks={tasks}
          progressMap={workspace.progressMap}
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setManualDate(d);
            setSearchParams({ date: d });
            setActiveTab('daily');
          }}
        />
      ) : activeTab === 'overdue' ? (
        <section aria-label="Overdue tasks and catch-up mode" className="space-y-5">
          <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                  <Sparkles aria-hidden="true" className="h-4 w-4 text-[var(--accent-amber-text)]" />
                  Catch-up Mode ({overdueTasks.length} overdue before {selectedDate})
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Redistributes overdue tasks onto upcoming <code className="font-mono">study</code>{' '}
                  days without altering designated <code className="font-mono">light_review</code>{' '}
                  rest days.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="catchup-per-day" className="text-xs text-[var(--text-muted)]">
                  Max/day
                </label>
                <input
                  id="catchup-per-day"
                  type="number"
                  min={1}
                  max={6}
                  value={catchUpPerDay}
                  onChange={(e) => setCatchUpPerDay(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 py-1 font-mono text-xs"
                />
                <button
                  type="button"
                  disabled={catchUpPreview.length === 0}
                  onClick={() => void handleApplyCatchUp()}
                  className="rounded-lg bg-[var(--accent-jade)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)] disabled:opacity-50"
                >
                  Apply Catch-up ({catchUpPreview.length})
                </button>
              </div>
            </div>

            {overdueTasks.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--accent-jade)]">
                Zero overdue tasks as of {selectedDate}.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {overdueTasks.slice(0, 25).map((task) => {
                  const plannedMove = catchUpPreview.find(
                    (c) => c.task.task_id === task.task_id,
                  );
                  return (
                    <li
                      key={task.task_id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">{task.title}</p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          {task.task_id} · Due {task.due_date}
                          {plannedMove ? ` → Proposed: ${plannedMove.targetDate}` : ''}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void rescheduleTaskDate({
                              planId: activePlan.plan_id,
                              taskId: task.task_id,
                              targetDate: selectedDate,
                              reason: 'Pulled into selected day',
                            })
                          }
                          className="rounded border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                        >
                          Move to {selectedDate}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateTaskProgressStatus({
                              planId: activePlan.plan_id,
                              taskId: task.task_id,
                              status: 'skipped',
                            })
                          }
                          className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-muted)]"
                        >
                          Skip
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Skipped Tasks ({skippedTasks.length})
              </h2>
              {skippedTasks.length > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleClearAllSkipped()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  Clear Skipped Status
                </button>
              ) : null}
            </div>
            {skippedTasks.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--text-muted)]">No skipped tasks.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {skippedTasks.map((t) => (
                  <li key={t.task_id} className="flex items-center justify-between">
                    <span>
                      <code className="font-mono">{t.task_id}</code> · {t.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void updateTaskProgressStatus({
                          planId: activePlan.plan_id,
                          taskId: t.task_id,
                          status: 'not_started',
                        })
                      }
                      className="text-[var(--accent-jade)] underline"
                    >
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : activeTab === 'review' ? (
        <WeeklyReviewPanel
          planId={activePlan.plan_id}
          days={days}
          tasks={tasks}
          progressMap={workspace.progressMap}
          sessions={workspace.sessions}
          attempts={workspace.attempts}
          notes={workspace.notes}
          currentWeekNo={activeDay?.week_no ?? 1}
          onJumpToWeekPlanner={() => setActiveTab('week')}
        />
      ) : !activeDay ? (
        <div className="card-surface rounded-xl border border-[var(--accent-amber)]/40 bg-[var(--accent-amber-soft)] p-5">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {isBeforePlan
              ? `Selected date (${selectedDate}) is before plan start (${activePlan.start_date}).`
              : isAfterPlan
                ? `Selected date (${selectedDate}) is after plan end (${activePlan.end_date}).`
                : `No plan day record found for ${selectedDate}.`}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const target = isAfterPlan ? activePlan.end_date : activePlan.start_date;
                setManualDate(target);
                setSearchParams({ date: target });
              }}
              className="rounded-lg bg-[var(--accent-jade)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade-fg)]"
            >
              Jump to {isAfterPlan ? `Plan End (${activePlan.end_date})` : `Plan Start (${activePlan.start_date})`}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Guided Next-Up Hero Focus Card */}
          {(() => {
            const completedCount = dailyTasks.filter((t) =>
              isTaskDoneStatus(workspace.progressMap.get(t.task_id)?.status),
            ).length;
            const nextTask = dailyTasks.find(
              (t) => !isTaskDoneStatus(workspace.progressMap.get(t.task_id)?.status),
            );
            const routeForTask = (t: (typeof dailyTasks)[number]) =>
              t.task_type === 'dsa_problem' || t.task_type === 'sql_exercise'
                ? `/practice?task=${encodeURIComponent(t.task_id)}`
                : t.task_type === 'project_milestone'
                  ? `/projects?task=${encodeURIComponent(t.task_id)}`
                  : t.task_type === 'mock_interview'
                    ? '/career'
                    : `/learn?task=${encodeURIComponent(t.task_id)}`;
            const pct =
              dailyTasks.length > 0 ? Math.round((completedCount / dailyTasks.length) * 100) : 0;

            return (
              <section
                aria-label="Start next training session"
                className="rounded-xl border border-[var(--accent-jade)]/35 bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-[var(--accent-jade-soft)] px-2.5 py-0.5 font-mono font-semibold text-[var(--accent-jade)]">
                        {nextTask ? `Up Next · ${nextTask.task_id}` : 'Day Complete'}
                      </span>
                      <span className="font-mono text-[var(--text-muted)]">
                        {completedCount}/{dailyTasks.length} tasks done ({pct}%)
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      {nextTask
                        ? nextTask.title
                        : dailyTasks.length > 0
                          ? `All ${dailyTasks.length} scheduled tasks complete for ${selectedDate}!`
                          : 'Light Review & Recovery Day'}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      {nextTask
                        ? `${nextTask.instructions}${nextTask.estimated_minutes ? ` · ~${nextTask.estimated_minutes} min` : ''}`
                        : 'Use the Review queue to reinforce flashcards or get a head start on tomorrow.'}
                    </p>
                  </div>

                  {nextTask ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={routeForTask(nextTask)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-xs font-semibold text-[var(--accent-jade-fg)] no-underline transition hover:brightness-110"
                      >
                        <Play aria-hidden="true" className="h-3.5 w-3.5" />
                        Start Session
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          void updateTaskProgressStatus({
                            planId: activePlan.plan_id,
                            taskId: nextTask.task_id,
                            status:
                              nextTask.task_type === 'dsa_problem'
                                ? 'solved_independently'
                                : 'completed',
                            completedDate: selectedDate,
                            revisionOffsets: activePlan.revision_offsets_days,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                        Mark Done
                      </button>
                    </div>
                  ) : null}
                </div>
                {dailyTasks.length > 0 ? (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-jade)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                ) : null}
              </section>
            );
          })()}

          {/* Summary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Week &amp; Phase</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)]">
                W{activeDay.week_no} · {activeDay.phase}
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--accent-jade)]">
                {activeDay.weekday} · {activeDay.day_type}
              </p>
            </div>
            <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Planned vs Actual Hours</p>
              <p className="mt-1 flex items-center gap-2 font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                <Clock aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
                {activeDay.planned_hours}h plan ·{' '}
                {(
                  sessionsForDay.reduce((s, x) => s + x.duration_seconds, 0) / 3600
                ).toFixed(1)}
                h actual
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Tracked independently</p>
            </div>
            <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Derived Daily Targets</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                DSA {derivedTargets?.derivedDsaTarget ?? activeDay.dsa_target} · SQL{' '}
                {derivedTargets?.derivedSqlTarget ?? activeDay.sql_target}
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                Original: DSA {activeDay.dsa_target} / SQL {activeDay.sql_target} · Apps:{' '}
                {activeDay.application_target}
              </p>
            </div>
            <div className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Queue &amp; Reviews Due</p>
              <p className="mt-1 flex items-center gap-2 font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                <Layers aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
                {dailyTasks.length} tasks · {upcomingReviews.length} reviews
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                Active milestones: {activeMilestones.length}
              </p>
            </div>
          </div>

          {/* Study Timer & Manual Logger */}
          <StudyTimerWidget
            planId={activePlan.plan_id}
            selectedDate={selectedDate}
            tasks={dailyTasks}
            sessionsForDay={sessionsForDay}
          />

          {/* Daily Time Blocks */}
          <section
            aria-labelledby="daily-blocks-heading"
            className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <h2
              id="daily-blocks-heading"
              className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
            >
              <Calendar aria-hidden="true" className="h-4 w-4 text-[var(--accent-jade)]" />
              Daily Time Blocks &amp; Buffers
            </h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'DSA Block', value: activeDay.dsa_block },
                { label: 'DSA Assignment', value: activeDay.dsa_assignment },
                { label: 'CS & SQL Block', value: activeDay.cs_sql_block },
                { label: 'Project Block', value: activeDay.project_block },
                { label: 'College / Gym / Rest Buffer', value: activeDay.college_gym_rest },
                { label: 'Evening Action / Applications', value: activeDay.evening_action },
              ].map((block) => (
                <div
                  key={block.label}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <dt className="text-xs font-medium text-[var(--text-muted)]">{block.label}</dt>
                  <dd className="mt-1 text-sm text-[var(--text-primary)]">{block.value || '—'}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Active Project Milestone Windows */}
          {activeMilestones.length > 0 ? (
            <section
              aria-labelledby="milestone-windows-heading"
              className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <h2
                id="milestone-windows-heading"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Active Project Milestone Windows (not repeat-counted)
              </h2>
              <ul className="mt-3 space-y-2">
                {activeMilestones.map((ms) => {
                  const prog = workspace.progressMap.get(ms.task_id);
                  return (
                    <li
                      key={ms.task_id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {ms.title}
                        </p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {ms.task_id} · Window: {ms.scheduled_date} → {ms.due_date} · Status:{' '}
                          {prog?.status ?? 'not_started'}
                        </p>
                      </div>
                      <Link
                        to={`/projects?task=${encodeURIComponent(ms.task_id)}`}
                        className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-jade)] no-underline hover:bg-[var(--bg-hover)]"
                      >
                        Open Milestone
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {/* Dynamic Tasks Scheduled Today */}
          <section
            aria-labelledby="scheduled-tasks-heading"
            className="card-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="scheduled-tasks-heading"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Scheduled Practice &amp; Lessons ({dailyTasks.length})
              </h2>
              {overdueTasks.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('overdue')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-amber-text)]"
                >
                  <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
                  {overdueTasks.length} overdue
                </button>
              ) : null}
            </div>

            {dailyTasks.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                No tasks scheduled on {selectedDate}. Use Week &amp; Calendar to move tasks or
                enjoy your rest day.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {dailyTasks.map((task) => {
                  const prog = workspace.progressMap.get(task.task_id);
                  const done = isTaskDoneStatus(prog?.status);
                  return (
                    <li
                      key={task.task_id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-jade)]">
                            {task.task_id}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-muted)]">
                            {task.task_type} · {task.difficulty}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {task.instructions}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={
                            task.task_type === 'dsa_problem' || task.task_type === 'sql_exercise'
                              ? `/practice?task=${encodeURIComponent(task.task_id)}`
                              : task.task_type === 'project_milestone'
                                ? `/projects?task=${encodeURIComponent(task.task_id)}`
                                : task.task_type === 'mock_interview'
                                  ? '/career'
                                  : `/learn?task=${encodeURIComponent(task.task_id)}`
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-jade-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-jade)] no-underline hover:brightness-110"
                        >
                          Open
                          <ArrowRight aria-hidden="true" className="h-3 w-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            void updateTaskProgressStatus({
                              planId: activePlan.plan_id,
                              taskId: task.task_id,
                              status: done
                                ? 'not_started'
                                : task.task_type === 'dsa_problem'
                                  ? 'solved_independently'
                                  : 'completed',
                              completedDate: selectedDate,
                              revisionOffsets: activePlan.revision_offsets_days,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            done
                              ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                          {done ? 'Completed' : 'Mark Complete'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void updateTaskProgressStatus({
                              planId: activePlan.plan_id,
                              taskId: task.task_id,
                              status: 'skipped',
                            })
                          }
                          aria-label={`Skip ${task.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <SkipForward aria-hidden="true" className="h-3.5 w-3.5" />
                          Skip
                        </button>

                        {task.practice_url ? (
                          <a
                            href={task.practice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-jade)] no-underline hover:bg-[var(--bg-hover)]"
                          >
                            Practice Site
                            <ExternalLink aria-hidden="true" className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
