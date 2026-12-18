import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react';
import { useMemo, useState } from 'react';
import { rescheduleTaskDate } from '@/db/repositories/progressRepository';
import {
  computeDerivedDayTargets,
  getTasksForDate,
  isTaskDoneStatus,
} from '@/domain/calculations/planner';
import type { PlanDay, PlanTask, TaskProgressRecord } from '@/domain/types/plan';
import { useUiStore } from '@/stores/uiStore';

interface WeekCalendarViewProps {
  planId: string;
  days: PlanDay[];
  tasks: PlanTask[];
  progressMap: Map<string, TaskProgressRecord>;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function WeekCalendarView({
  planId,
  days,
  tasks,
  progressMap,
  selectedDate,
  onSelectDate,
}: WeekCalendarViewProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const maxWeek = useMemo(
    () => days.reduce((max, d) => Math.max(max, d.week_no), 1),
    [days],
  );
  const initialWeek = useMemo(() => {
    return days.find((d) => d.date === selectedDate)?.week_no ?? 1;
  }, [days, selectedDate]);

  const [weekNo, setWeekNo] = useState(initialWeek);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [viewKind, setViewKind] = useState<'week' | 'calendar'>('week');

  const weekDays = useMemo(
    () => days.filter((d) => d.week_no === weekNo),
    [days, weekNo],
  );

  const handleMoveTask = async (taskId: string, targetDate: string) => {
    const targetDay = days.find((d) => d.date === targetDate);
    await rescheduleTaskDate({
      planId,
      taskId,
      targetDate,
      reason:
        targetDay?.day_type === 'light_review'
          ? 'Manual user override onto light_review day'
          : 'Schedule drag/move override',
    });
    pushToast({
      title: 'Task rescheduled',
      description: `Task ${taskId} moved to ${targetDate} (original plan date preserved).`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={weekNo <= 1}
            onClick={() => setWeekNo((w) => Math.max(1, w - 1))}
            aria-label="Previous week"
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
            Week {weekNo} of {maxWeek}
            {weekDays[0] ? ` (${weekDays[0].date} → ${weekDays[weekDays.length - 1]!.date})` : ''}
          </span>
          <button
            type="button"
            disabled={weekNo >= maxWeek}
            onClick={() => setWeekNo((w) => Math.min(maxWeek, w + 1))}
            aria-label="Next week"
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-primary)] disabled:opacity-40"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewKind('week')}
            aria-pressed={viewKind === 'week'}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              viewKind === 'week'
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            Week Planner (Drag &amp; Move)
          </button>
          <button
            type="button"
            onClick={() => setViewKind('calendar')}
            aria-pressed={viewKind === 'calendar'}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              viewKind === 'calendar'
                ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            Full 134-Day Grid
          </button>
        </div>
      </div>

      {viewKind === 'week' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {weekDays.map((day) => {
            const { dailyTasks, activeMilestones } = getTasksForDate(
              day.date,
              tasks,
              progressMap,
            );
            const targets = computeDerivedDayTargets(day, tasks, progressMap);
            const isSelected = day.date === selectedDate;
            const isRest = day.day_type === 'light_review';

            return (
              <section
                key={day.date}
                aria-label={`${day.date} (${day.weekday})`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (taskId) {
                    void handleMoveTask(taskId, day.date);
                    setDraggedTaskId(null);
                  }
                }}
                className={`flex flex-col rounded-xl border p-3.5 ${
                  isSelected
                    ? 'border-[var(--accent-jade)] bg-[var(--bg-surface)]'
                    : isRest
                      ? 'border-[var(--accent-amber)]/40 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectDate(day.date)}
                    className="text-left"
                  >
                    <p className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {day.date} · {day.weekday}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {day.planned_hours}h ·{' '}
                      <span
                        className={
                          isRest ? 'font-semibold text-[var(--accent-amber-text)]' : ''
                        }
                      >
                        {day.day_type}
                      </span>
                    </p>
                  </button>

                  <div className="text-right font-mono text-[10px] text-[var(--text-muted)]">
                    <p>
                      DSA {targets.derivedDsaTarget}
                      {targets.derivedDsaTarget !== targets.originalDsaTarget
                        ? ` (orig ${targets.originalDsaTarget})`
                        : ''}
                    </p>
                    <p>
                      SQL {targets.derivedSqlTarget}
                      {targets.derivedSqlTarget !== targets.originalSqlTarget
                        ? ` (orig ${targets.originalSqlTarget})`
                        : ''}
                    </p>
                  </div>
                </div>

                {activeMilestones.length > 0 ? (
                  <div className="mt-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 font-mono text-[10px] text-[var(--accent-jade)]">
                    Milestone window: {activeMilestones.map((m) => m.task_id).join(', ')}
                  </div>
                ) : null}

                <ul className="mt-3 space-y-2">
                  {dailyTasks.map((task) => {
                    const prog = progressMap.get(task.task_id);
                    const done = isTaskDoneStatus(prog?.status);
                    const isOverridden =
                      Boolean(prog?.rescheduled_date) &&
                      prog?.rescheduled_date !== task.scheduled_date;

                    return (
                      <li
                        key={task.task_id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task.task_id);
                          e.dataTransfer.setData('text/plain', task.task_id);
                        }}
                        className={`rounded-lg border p-2 text-xs ${
                          done
                            ? 'border-[var(--accent-jade)]/40 bg-[var(--accent-jade-soft)]/50'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <div className="flex items-start gap-1.5">
                          <GripVertical
                            aria-hidden="true"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--text-muted)]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-[var(--text-primary)]">
                              {task.title}
                            </p>
                            <p className="font-mono text-[10px] text-[var(--text-muted)]">
                              {task.task_id} · {task.task_type}
                              {isOverridden ? ` (orig ${task.scheduled_date})` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor={`move-${task.task_id}`}
                            className="visually-hidden"
                          >
                            Reschedule {task.title}
                          </label>
                          <select
                            id={`move-${task.task_id}`}
                            value={prog?.rescheduled_date ?? task.scheduled_date}
                            onChange={(e) => void handleMoveTask(task.task_id, e.target.value)}
                            className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]"
                          >
                            {weekDays.map((wd) => (
                              <option key={wd.date} value={wd.date}>
                                Move to {wd.date} ({wd.weekday})
                              </option>
                            ))}
                          </select>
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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
          {days.map((day) => {
            const targets = computeDerivedDayTargets(day, tasks, progressMap);
            const isSelected = day.date === selectedDate;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => {
                  onSelectDate(day.date);
                  setWeekNo(day.week_no);
                }}
                className={`rounded-lg border p-2 text-left ${
                  isSelected
                    ? 'border-[var(--accent-jade)] bg-[var(--accent-jade-soft)]'
                    : day.day_type === 'light_review'
                      ? 'border-[var(--accent-amber)]/35 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <p className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {day.date.slice(5)} · {day.weekday}
                </p>
                <p className="font-mono text-[10px] text-[var(--text-muted)]">
                  W{day.week_no} · {day.planned_hours}h
                </p>
                <p className="mt-1 font-mono text-[10px] text-[var(--accent-jade)]">
                  D:{targets.derivedDsaTarget} S:{targets.derivedSqlTarget}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
