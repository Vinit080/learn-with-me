import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { db } from '@/db/dexie/database';
import { setActivePlanId } from '@/db/repositories/planRepository';
import { recordPracticeAttempt } from '@/db/repositories/practiceRepository';
import { logStudySessionSafe } from '@/db/repositories/progressRepository';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';

async function seedAnalyticsUiPlan() {
  await db.plans.put({
    schema_version: '1.0.0',
    plan_id: 'p6-ui',
    plan_title: 'Phase 6 Analytics UI Plan',
    start_date: '2026-12-18',
    end_date: '2026-12-19',
    target_ctc_lpa: 12,
    target_roles: 'SDE I',
    dsa_language: 'Java',
    time_zone: 'Asia/Kolkata',
    days_count: 2,
    dsa_target: 300,
    sql_target: 100,
    system_design_target: 20,
    application_target: 300,
    mock_target: 16,
    project_milestone_target: 16,
    import_mode: 'canonical',
    revision_offsets_days: [1, 7, 21],
    fingerprint: 'fp6',
    imported_at: new Date().toISOString(),
  });

  await db.days.bulkPut([
    {
      plan_id: 'p6-ui',
      date: '2026-12-18',
      weekday: 'Fri',
      week_no: 1,
      phase: 'P1',
      planned_hours: 6,
      dsa_target: 2,
      sql_target: 1,
      application_target: 0,
      dsa_block: 'Arrays',
      dsa_assignment: 'D001',
      cs_sql_block: 'CS01-1',
      project_block: 'P01',
      college_gym_rest: 'Normal',
      evening_action: 'Revise',
      day_type: 'study',
    },
    {
      plan_id: 'p6-ui',
      date: '2026-12-19',
      weekday: 'Sat',
      week_no: 1,
      phase: 'P1',
      planned_hours: 6,
      dsa_target: 2,
      sql_target: 1,
      application_target: 0,
      dsa_block: 'Arrays',
      dsa_assignment: 'D002',
      cs_sql_block: 'CS01-2',
      project_block: 'P01',
      college_gym_rest: 'Normal',
      evening_action: 'Revise',
      day_type: 'study',
    },
  ]);

  await db.nodes.put({
    plan_id: 'p6-ui',
    node_id: 'DSA-01',
    parent_id: null,
    track: 'dsa',
    kind: 'module',
    title: 'Arrays & Hashing',
    lesson_outline: 'Arrays',
    objective: 'Hashing',
    resource_ids: [],
    sort_order: 1,
    start_date: '2026-12-18',
    due_date: '2026-12-19',
  });

  await db.tasks.put({
    plan_id: 'p6-ui',
    task_id: 'D001',
    node_id: 'DSA-01',
    task_type: 'dsa_problem',
    scheduled_date: '2026-12-18',
    due_date: '2026-12-18',
    title: 'Two Sum',
    instructions: 'Solve',
    difficulty: 'easy',
    estimated_minutes: 30,
    source_ref: '',
    status_default: 'planned',
  });

  await setActivePlanId('p6-ui');
}

describe('Phase 6 Live Analytics UI integration', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it('reacts live when IndexedDB attempts and study sessions are persisted', async () => {
    await seedAnalyticsUiPlan();

    render(
      <MemoryRouter initialEntries={['/analytics']}>
        <Routes>
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const zeroRatios = await screen.findAllByText('0 / 300');
    expect(zeroRatios).toHaveLength(2);
    expect(screen.getByText('0h / 12h')).toBeInTheDocument();

    await recordPracticeAttempt({
      planId: 'p6-ui',
      taskId: 'D001',
      outcome: 'solved_independently',
      durationSeconds: 1800,
      codeLanguage: 'Java',
      codeSnapshot: '// solved',
      notes: '',
      attemptDate: '2026-12-18',
    });

    await logStudySessionSafe({
      plan_id: 'p6-ui',
      task_id: 'D001',
      node_id: 'DSA-01',
      started_at: '2026-12-18T09:00:00+05:30',
      ended_at: '2026-12-18T11:00:00+05:30',
      duration_seconds: 7200,
      study_date: '2026-12-18',
      source: 'manual',
      notes: 'Live update test',
    });

    await waitFor(() => {
      expect(screen.getByText('1 / 300')).toBeInTheDocument();
      expect(screen.getByText('2h / 12h')).toBeInTheDocument();
    });
  });
});
