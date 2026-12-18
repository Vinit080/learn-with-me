import { ArrowRight, Flag, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { routeForTask } from '@/app/taskRoute';
import { getEffectiveTaskDate, isTaskDoneStatus } from '@/domain/calculations/planner';
import { getTodayKolkataIsoDate } from '@/domain/date';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { startPlacementPlan } from '@/services/placementPlan';

const steps = ['Your goal', 'Your pace', 'Your practice', 'Your next step'];
const stops = [[36, 132], [193, 104], [360, 80], [518, 36]] as const;

export function FocusWalkthrough() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [minutes, setMinutes] = useState(25);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { activePlan, days, tasks } = useActivePlan();
  const { progressMap } = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const today = getTodayKolkataIsoDate();
  const day = days.find(d => d.date === today) ?? (days[0] && today < days[0].date ? days[0] : days.at(-1));
  const light = day?.day_type === 'light_review';
  const live = tasks.filter(t => {
    const p = progressMap.get(t.task_id);
    return !p?.archived_orphan && p?.status !== 'archived_orphan';
  });
  const done = live.filter(t => isTaskDoneStatus(progressMap.get(t.task_id)?.status)).length;
  const candidates = live.filter(t => {
    const status = progressMap.get(t.task_id)?.status;
    return !isTaskDoneStatus(status) && status !== 'skipped' && day && getEffectiveTaskDate(t, progressMap) <= day.date;
  });
  const next = candidates.find(t => getEffectiveTaskDate(t, progressMap) === day?.date) ?? candidates[0];
  const review = !!activePlan && (light || !next);
  const goal = activePlan?.target_roles ?? 'SDE I, backend or full-stack';
  const pace = minutes === 10 ? 'Read the prompt and write one example by hand.'
    : minutes === 25 ? 'Attempt it from memory, then check one edge case.'
    : 'Try a full solution, test it and explain the trade-offs aloud.';
  const pages = [
    {
      title: done ? 'You’ve already built momentum.' : 'Start with one small win.',
      message: done
        ? `You’ve completed ${done} of ${live.length} tasks. Think of one thing you can do today that felt difficult when you started.`
        : `Picture yourself interviewing for a role in ${goal}. What’s one idea you’d love to explain with confidence? This session is a place to practise it.`,
      tip: activePlan ? `Week ${day?.week_no} · ${day?.phase}` : '20 weeks · Five phases · One session at a time',
    },
    {
      title: light ? 'Give yourself room to recover.' : 'How much time do you have?',
      message: light ? 'Today is for light review. Revisit a single mistake, then take the rest of the day off.'
        : 'Choose a time that fits your energy today. Even ten focused minutes can turn a confusing idea into a question you know how to ask.',
      tip: 'Silence notifications, close extra tabs and set a clear stopping point.',
    },
    {
      title: 'Make it stick.',
      message: review
        ? 'Open a due card or a recent mistake. Explain it without looking. If you get stuck, read just enough to try again.'
        : `Give yourself ${minutes} minutes. ${pace} If you need a hint, write down what it helped you notice.`,
      tip: 'Save one sentence in your notes about what you’ll try differently next time.',
    },
    {
      title: review ? 'Finish with a little reflection.' : 'You’re ready. Begin here.',
      message: review ? 'One clear takeaway is enough. Open Revision, check what’s due and give yourself permission to stop.'
        : activePlan ? `Your focus for the next ${minutes} minutes is “${next?.title}”. Open it, take one step and record what you learned.`
        : 'Start the placement plan with Java collections, hashing and your first API. Your weekly tracker will show each task as you finish it.',
      tip: light ? 'Rest is part of the plan.' : 'When you finish, stretch, drink some water and choose your next starting point.',
    },
  ];
  const page = pages[step]!;
  async function advance() {
    if (step < pages.length - 1) {
      setStep(step + 1);
      return;
    }
    setBusy(true);
    try {
      if (!activePlan) await startPlacementPlan();
      dialog.current?.close();
      navigate(!activePlan ? '/journey?week=1' : review || !next ? '/revision' : routeForTask(next));
    } catch {
      setError('Unable to open the plan. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-jade)]/50 px-3 py-2 text-xs font-semibold text-[var(--accent-jade)] hover:bg-[var(--accent-jade-soft)]"
        onClick={() => { setStep(0); setError(''); dialog.current?.showModal(); }}>
        <Flag size={15} /> Focus walkthrough
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className="max-h-[90dvh] overflow-auto">
        <div className="relative bg-[#0c1b27]">
          <svg aria-hidden="true" className="block w-full" viewBox="0 0 640 164">
            <circle cx="463" cy="64" r="44" fill="#ffc766" />
            <path d="M0 94L80 48 159 96 270 37 340 91 428 53 540 94 592 70 640 109V164H0Z" fill="#234257" />
            <path d="M0 107L137 78 241 124 358 74 401 111 518 25 640 129V164H0Z" fill="#235c61" />
            <path d="M0 143L80 112 131 132 193 97 277 136 360 73 411 99 518 31 640 142V164H0Z" fill="#123638" />
            <polyline points="36,132 193,104 360,80 518,36" fill="none" stroke="#a2c5c3" strokeDasharray="5 6" strokeWidth="2" />
            <polyline points={stops.slice(0, step + 1).map(p => p.join(',')).join(' ')} fill="none" stroke="#65e9ba" strokeWidth="3" />
            {stops.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={step === i ? 9 : 5} fill={i <= step ? '#65e9ba' : '#bad1d5'} stroke="#0c1b27" strokeWidth="3" />)}
            <path d="M518 29V8L541 14 518 20" stroke="#f6c676" fill="#f6c676" strokeWidth="2" />
          </svg>
          <button aria-label="Close walkthrough" onClick={() => dialog.current?.close()} className="absolute right-3 top-3 rounded-full bg-black/40 p-2 text-white"><X size={17} /></button>
        </div>
        <div className="space-y-4 p-5 sm:p-7">
          <div aria-live="polite" className="space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-jade)]">{step + 1} / 4 · {steps[step]}</p>
            <h2 id={titleId} className="text-2xl font-bold">{page.title}</h2>
            <p className="text-sm leading-6 text-[var(--text-muted)]">{page.message}</p>
          </div>
          {step === 1 && !light && (
            <div className="flex gap-2" role="group" aria-label="Focus time">
              {[10, 25, 45].map(n => <button key={n} aria-pressed={minutes === n} onClick={() => setMinutes(n)}
                className="flex-1 rounded-lg border border-[var(--border-strong)] py-3 text-sm font-semibold aria-pressed:border-[var(--accent-jade)] aria-pressed:bg-[var(--accent-jade-soft)]">{n} min</button>)}
            </div>
          )}
          <p className="rounded-lg bg-[var(--bg-canvas)] p-3 text-sm">{page.tip}</p>
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button className="p-2 text-sm" onClick={() => step ? setStep(step - 1) : dialog.current?.close()}>{step ? 'Back' : 'Maybe later'}</button>
            <button className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-[var(--accent-jade-fg)]" disabled={busy} onClick={advance}>
              {step < 3 ? 'Next' : !activePlan ? 'Start week 1' : review ? 'Open revision' : 'Open my task'} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
