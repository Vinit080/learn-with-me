import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Award,
  Bell,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { db } from '@/db/dexie/database';
import { updateApplication } from '@/db/repositories/careerRepository';
import { getPreferences } from '@/db/repositories/planRepository';
import {
  computeMockAverageScore,
  computeOfferSummary,
  getDueFollowUps,
  summarizeApplications,
} from '@/domain/calculations/career';
import { addDaysToIsoDate, getTodayKolkataIsoDate } from '@/domain/date';
import { ApplicationPipelinePanel } from '@/features/career/ApplicationPipelinePanel';
import { MockInterviewPanel } from '@/features/career/MockInterviewPanel';
import { FirstRunImportCard } from '@/features/import/FirstRunImportCard';
import { useActivePlan } from '@/hooks/useActivePlan';
import { usePlanWorkspaceState } from '@/hooks/usePlanWorkspaceState';
import { useUiStore } from '@/stores/uiStore';

type CareerTab = 'pipeline' | 'mocks' | 'offers' | 'followups';

export function CareerPage() {
  const { activePlan, tasks } = useActivePlan();
  const workspace = usePlanWorkspaceState(activePlan?.plan_id ?? null);
  const prefs = useLiveQuery(() => db.preferences.get('default'));
  const pushToast = useUiStore((s) => s.pushToast);

  const [params] = useSearchParams();
  const mockId = params.get('mock');
  const [activeTab, setActiveTab] = useState<CareerTab>(mockId ? 'mocks' : 'pipeline');
  const todayIso = prefs?.selected_date ?? getTodayKolkataIsoDate();

  const mockTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.task_type === 'mock_interview')
        .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)),
    [tasks],
  );

  const appSummary = useMemo(
    () => summarizeApplications(workspace.applications),
    [workspace.applications],
  );

  const dueFollowUps = useMemo(
    () => getDueFollowUps(workspace.applications, todayIso),
    [workspace.applications, todayIso],
  );

  const offerSummary = useMemo(
    () => computeOfferSummary(workspace.applications, activePlan?.target_ctc_lpa ?? 12),
    [workspace.applications, activePlan?.target_ctc_lpa],
  );

  const overallMockAvg = useMemo(() => {
    const scored = workspace.mockFeedback
      .map((m) => computeMockAverageScore(m).average)
      .filter((v): v is number => v !== null);
    if (scored.length === 0) return null;
    return Number((scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(2));
  }, [workspace.mockFeedback]);

  const handleToggleBrowserNotifications = async () => {
    const current = await getPreferences();
    const nextValue = !current.browser_notifications_opt_in;
    if (nextValue && typeof window !== 'undefined' && 'Notification' in window) {
      if (window.Notification.permission === 'default') {
        await window.Notification.requestPermission();
      }
    }
    await db.preferences.put({
      ...current,
      browser_notifications_opt_in: nextValue,
      updated_at: new Date().toISOString(),
    });
    pushToast({
      title: nextValue
        ? 'Browser follow-up reminders opted in'
        : 'Browser reminders opted out (in-app reminders stay active)',
      tone: 'info',
    });
  };

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Career</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Application Kanban tracker, referral logs, mock interview rubrics, and ₹12 LPA target
            tracker.
          </p>
        </div>
        <FirstRunImportCard
          areaTitle="Career"
          areaDescription="Import your workbook to track application targets, mock interview schedules, and CTC benchmarks."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">Career</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Kanban pipeline, distinct submitted application count, mock interview studio, and ₹
            {activePlan.target_ctc_lpa} LPA offer benchmark.
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-muted)]">
          Reference date: <strong className="text-[var(--text-primary)]">{todayIso}</strong>
        </div>
      </header>

      {/* Honest Career KPI Strip */}
      <section aria-label="Career summary metrics" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Submitted (Distinct)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent-jade)]">
            {appSummary.distinctSubmittedCount} / {activePlan.application_target}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {appSummary.draftCount} drafts excluded
            {appSummary.duplicateSubmittedCount > 0
              ? ` · ${appSummary.duplicateSubmittedCount} duplicate ignored`
              : ''}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Active OA + Interviews</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {appSummary.byStage.oa + appSummary.byStage.interview}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {appSummary.byStage.oa} OA · {appSummary.byStage.interview} Interviews
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Mock Rubric Average</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {overallMockAvg !== null ? `${overallMockAvg} / 10` : 'Unscored'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {workspace.mockFeedback.length} recorded · {mockTasks.length} scheduled
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-muted)]">Target ₹{offerSummary.targetCtcLpa} LPA</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent-amber)]">
            {offerSummary.highestCtcLpa !== null ? `₹${offerSummary.highestCtcLpa} LPA` : 'No offers yet'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {offerSummary.offerCount} logged offer(s)
            {offerSummary.gapToTargetLpa !== null
              ? offerSummary.targetMet
                ? ' · Target achieved!'
                : ` · ₹${offerSummary.gapToTargetLpa} LPA gap`
              : ''}
          </p>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Career workspace views"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3"
      >
        {(
          [
            ['pipeline', 'Pipeline & Kanban', Briefcase],
            ['mocks', `Mock Interviews (${mockTasks.length})`, ClipboardList],
            ['offers', 'Offer & ₹12 LPA Target', Award],
            ['followups', `Follow-ups Due (${dueFollowUps.length})`, CalendarClock],
          ] as const
        ).map(([tabId, label, Icon]) => {
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tabId)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-[var(--accent-jade)] bg-[var(--accent-jade)]/15 text-[var(--accent-jade)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'pipeline' ? (
        <ApplicationPipelinePanel
          planId={activePlan.plan_id}
          applications={workspace.applications}
        />
      ) : null}

      {activeTab === 'mocks' ? (
        <MockInterviewPanel
          planId={activePlan.plan_id}
          initialTaskId={mockId}
          mockTasks={mockTasks}
          progressMap={workspace.progressMap}
          mockFeedback={workspace.mockFeedback}
          revisionOffsets={activePlan.revision_offsets_days}
        />
      ) : null}

      {activeTab === 'offers' ? (
        <section
          aria-label="Offer comparison and CTC target"
          className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                ₹{activePlan.target_ctc_lpa} LPA Offer & Compensation Tracker
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tracks actual logged offers vs {activePlan.target_roles}. Zero synthetic placement
                probabilities or guesses are shown.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)]">
              <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
              Honest data only
            </span>
          </div>

          {workspace.applications.filter((a) => a.stage === 'offer').length === 0 ? (
            <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs text-[var(--text-muted)]">
              No offers logged yet. When an application moves to &quot;Offer&quot;, record its CTC
              and Base LPA to compare offers side by side against your ₹{activePlan.target_ctc_lpa}{' '}
              LPA goal.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {workspace.applications
                .filter((a) => a.stage === 'offer')
                .map((offer) => (
                  <article
                    key={offer.id}
                    className="rounded-lg border border-emerald-500/30 bg-[var(--bg-canvas)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {offer.company}
                      </h3>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                        {offer.ctc_lpa !== null ? `₹${offer.ctc_lpa} LPA CTC` : 'CTC TBD'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{offer.role}</p>
                    <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">
                      Base: {offer.base_lpa !== null ? `₹${offer.base_lpa} LPA` : 'Not specified'} ·
                      Delta vs goal:{' '}
                      {offer.ctc_lpa !== null
                        ? `${offer.ctc_lpa - activePlan.target_ctc_lpa >= 0 ? '+' : ''}${(offer.ctc_lpa - activePlan.target_ctc_lpa).toFixed(2)} LPA`
                        : '—'}
                    </p>
                  </article>
                ))}
            </div>
          )}
        </section>
      ) : null}

      {activeTab === 'followups' ? (
        <section
          aria-label="Follow-up reminders and notification opt-in"
          className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Due Follow-Ups ({dueFollowUps.length})
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Applications with follow-up date ≤ {todayIso} (excluding closed/offer rows).
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleBrowserNotifications}
              aria-pressed={Boolean(prefs?.browser_notifications_opt_in)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Bell aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
              {prefs?.browser_notifications_opt_in
                ? 'Browser Reminders: Opted In'
                : 'Enable Opt-In Browser Alerts'}
            </button>
          </div>

          {dueFollowUps.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No overdue or due follow-ups as of {todayIso}.
            </p>
          ) : (
            <ul className="space-y-2">
              {dueFollowUps.map((app) => (
                <li
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      {app.company} — {app.role}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--accent-amber)]">
                      Follow-up due {app.follow_up_date}
                      {app.referral_contact ? ` · Contact: ${app.referral_contact}` : ''}
                    </p>
                  </div>
                  {app.id !== undefined ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void updateApplication(app.id!, {
                            follow_up_date: addDaysToIsoDate(todayIso, 3),
                          })
                        }
                        className="rounded border border-[var(--border-strong)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                      >
                        Snooze +3d
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateApplication(app.id!, { follow_up_date: null })}
                        className="inline-flex items-center gap-1 rounded bg-[var(--accent-jade)] px-2.5 py-1 text-xs font-semibold text-slate-950"
                      >
                        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Mark Followed Up
                      </button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
