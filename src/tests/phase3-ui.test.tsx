import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/App';
import { db } from '@/db/dexie/database';
import { commitParsedWorkbook } from '@/db/repositories/planRepository';
import type { ParsedWorkbook } from '@/domain/types/plan';

const seedWorkbook: ParsedWorkbook = {
  meta: {
    schema_version: '1.0.0',
    plan_id: 'p3_ui_plan',
    plan_title: 'Ascend Phase 3 UI Test Plan',
    start_date: '2026-12-18',
    end_date: '2026-12-19',
    target_ctc_lpa: 12,
    target_roles: 'SDE I',
    dsa_language: 'Java',
    time_zone: 'Asia/Kolkata',
    days_count: 2,
    dsa_target: 2,
    sql_target: 0,
    system_design_target: 0,
    application_target: 0,
    mock_target: 0,
    project_milestone_target: 0,
    import_mode: 'seed_only',
    revision_offsets_days: [1, 7, 21],
  },
  days: [
    {
      plan_id: 'p3_ui_plan',
      date: '2026-12-18',
      weekday: 'Fri',
      week_no: 1,
      phase: 'Foundation',
      planned_hours: 6.5,
      dsa_target: 1,
      sql_target: 0,
      application_target: 0,
      dsa_block: '7:30-9:30 AM: DSA',
      dsa_assignment: 'D001: Two Sum',
      cs_sql_block: 'Git basics',
      project_block: 'EOP setup',
      college_gym_rest: 'Gym 5:30 PM',
      evening_action: 'Review notes',
      day_type: 'study',
    },
    {
      plan_id: 'p3_ui_plan',
      date: '2026-12-19',
      weekday: 'Sat',
      week_no: 1,
      phase: 'Foundation',
      planned_hours: 6.5,
      dsa_target: 1,
      sql_target: 0,
      application_target: 0,
      dsa_block: '7:30-9:30 AM: DSA',
      dsa_assignment: 'D002: Valid Anagram',
      cs_sql_block: 'Big-O',
      project_block: 'EOP setup',
      college_gym_rest: 'Gym',
      evening_action: 'Weekly review',
      day_type: 'study',
    },
  ],
  nodes: [
    {
      plan_id: 'p3_ui_plan',
      node_id: 'mod-a',
      parent_id: null,
      track: 'dsa',
      kind: 'module',
      title: 'Arrays & Hashing',
      lesson_outline: 'Hash maps',
      objective: 'O(n) lookups',
      resource_ids: [],
      sort_order: 1,
      start_date: '2026-12-18',
      due_date: '2026-12-18',
    },
    {
      plan_id: 'p3_ui_plan',
      node_id: 'mod-b',
      parent_id: null,
      track: 'dsa',
      kind: 'module',
      title: 'Sliding Window',
      lesson_outline: 'Window invariant',
      objective: 'Linear passes',
      resource_ids: [],
      sort_order: 2,
      start_date: '2026-12-19',
      due_date: '2026-12-19',
    },
  ],
  edges: [
    {
      plan_id: 'p3_ui_plan',
      edge_id: 'e1',
      from_node_id: 'mod-a',
      to_node_id: 'mod-b',
      relationship: 'requires',
    },
  ],
  tasks: [
    {
      plan_id: 'p3_ui_plan',
      task_id: 'D001',
      node_id: 'mod-a',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Two Sum',
      instructions: 'Solve with HashMap',
      difficulty: 'easy',
      estimated_minutes: 20,
      practice_url: null,
      resource_ids: [],
      completion_criteria: 'Accepted',
      workspace_type: 'code',
      notes: '',
    },
    {
      plan_id: 'p3_ui_plan',
      task_id: 'D002',
      node_id: 'mod-b',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-19',
      due_date: '2026-12-19',
      title: 'Valid Anagram',
      instructions: 'Solve with char counts',
      difficulty: 'easy',
      estimated_minutes: 20,
      practice_url: null,
      resource_ids: [],
      completion_criteria: 'Accepted',
      workspace_type: 'code',
      notes: '',
    },
  ],
  resources: [],
  sqlSchema: [],
  schemaDocs: [],
  fingerprint: 'fp-p3-ui',
};

describe('Phase 3 Roadmap & Today UI integration', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
    localStorage.clear();
    await commitParsedWorkbook(seedWorkbook, { mode: 'fresh' });
  });

  it('opens blocked node in accessible Roadmap view and allows prerequisite override with reason', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/roadmap']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const treeTab = await screen.findByRole('tab', { name: /Accessible List \/ Tree/i });
    await user.click(treeTab);

    const modBBtn = await screen.findByRole('button', { name: /Sliding Window/i });
    await user.click(modBBtn);

    const overrideBtn = await screen.findByRole('button', { name: /Override prerequisite/i });
    await user.click(overrideBtn);

    const reasonInput = screen.getByPlaceholderText(/Reason for overriding required prerequisite/i);
    await user.type(reasonInput, 'Already practiced arrays earlier');
    await user.click(screen.getByRole('button', { name: /Confirm Override/i }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Override prerequisite/i })).not.toBeInTheDocument();
    });
  });

  it('displays Day 1 tasks in Today view, marks completion, and persists study timer across reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter initialEntries={['/today?date=2026-12-18']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText('Two Sum')).length).toBeGreaterThanOrEqual(1);

    const startTimerBtn = screen.getByRole('button', { name: /Start Timer/i });
    await user.click(startTimerBtn);
    expect(screen.getByRole('button', { name: /Pause/i })).toBeInTheDocument();

    // Unmount and remount to simulate browser reload
    unmount();
    render(
      <MemoryRouter initialEntries={['/today?date=2026-12-18']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(await screen.findByRole('button', { name: /Pause/i })).toBeInTheDocument();

    const markCompleteBtn = screen.getByRole('button', { name: /Mark Complete/i });
    await user.click(markCompleteBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Completed/i })).toBeInTheDocument();
    });
  });
});
