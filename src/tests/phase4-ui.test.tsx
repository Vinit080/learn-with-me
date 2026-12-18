import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/App';
import { db } from '@/db/dexie/database';
import { commitParsedWorkbook } from '@/db/repositories/planRepository';
import { updateTaskProgressStatus } from '@/db/repositories/progressRepository';
import type { ParsedWorkbook } from '@/domain/types/plan';

const p4Workbook: ParsedWorkbook = {
  meta: {
    schema_version: '1.0.0',
    plan_id: 'p4_ui_plan',
    plan_title: 'Ascend Phase 4 Test Plan',
    start_date: '2026-12-18',
    end_date: '2027-04-30',
    target_ctc_lpa: 12,
    target_roles: 'SDE I',
    dsa_language: 'Java',
    time_zone: 'Asia/Kolkata',
    days_count: 1,
    dsa_target: 1,
    sql_target: 1,
    system_design_target: 0,
    application_target: 0,
    mock_target: 0,
    project_milestone_target: 0,
    import_mode: 'seed_only',
    revision_offsets_days: [1, 7, 21],
  },
  days: [
    {
      plan_id: 'p4_ui_plan',
      date: '2026-12-18',
      weekday: 'Fri',
      week_no: 1,
      phase: 'Foundation',
      planned_hours: 6.5,
      dsa_target: 1,
      sql_target: 1,
      application_target: 0,
      dsa_block: 'DSA',
      dsa_assignment: 'D001',
      cs_sql_block: 'CS01-1 + S001',
      project_block: 'P01',
      college_gym_rest: 'Gym',
      evening_action: 'Review',
      day_type: 'study',
    },
  ],
  nodes: [
    {
      plan_id: 'p4_ui_plan',
      node_id: 'dsa-arrays-hashing',
      parent_id: null,
      track: 'dsa',
      kind: 'module',
      title: 'Arrays & Hashing',
      lesson_outline: 'Hash maps',
      objective: 'O(n)',
      resource_ids: [],
      sort_order: 1,
      start_date: '2026-12-18',
      due_date: '2026-12-31',
    },
    {
      plan_id: 'p4_ui_plan',
      node_id: 'cs-w01',
      parent_id: null,
      track: 'cs',
      kind: 'module',
      title: 'Collections, Big-O, Git',
      lesson_outline: 'Java collections',
      objective: 'Master collections',
      resource_ids: [],
      sort_order: 2,
      start_date: '2026-12-18',
      due_date: '2026-12-20',
    },
    {
      plan_id: 'p4_ui_plan',
      node_id: 'sql-select-filter',
      parent_id: null,
      track: 'sql',
      kind: 'module',
      title: 'SELECT/filter',
      lesson_outline: 'Postgres SELECT',
      objective: 'Filter queries',
      resource_ids: [],
      sort_order: 3,
      start_date: '2026-12-18',
      due_date: '2026-12-29',
    },
  ],
  edges: [],
  tasks: [
    {
      plan_id: 'p4_ui_plan',
      task_id: 'D001',
      node_id: 'dsa-arrays-hashing',
      task_type: 'dsa_problem',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Two Sum',
      instructions: 'Implement in Java independently.',
      difficulty: 'easy',
      estimated_minutes: 20,
      practice_url: 'https://leetcode.com/problems/two-sum/',
      resource_ids: [],
      completion_criteria: 'Accepted O(n) Java solution',
      workspace_type: 'code',
      notes: '',
    },
    {
      plan_id: 'p4_ui_plan',
      task_id: 'S001',
      node_id: 'sql-select-filter',
      task_type: 'sql_exercise',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'List active users ordered by signup date descending.',
      instructions: 'Query users table.',
      difficulty: 'easy',
      estimated_minutes: 15,
      practice_url: null,
      resource_ids: [],
      completion_criteria: 'Verified output',
      workspace_type: 'sql',
      notes: '',
    },
    {
      plan_id: 'p4_ui_plan',
      task_id: 'CS01-1',
      node_id: 'cs-w01',
      task_type: 'cs_lesson',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-18',
      title: 'Java collections',
      instructions: 'Learn Java collections.',
      difficulty: 'easy',
      estimated_minutes: 30,
      practice_url: null,
      resource_ids: [],
      completion_criteria: '5 recall questions',
      workspace_type: 'lesson',
      notes: '',
    },
  ],
  resources: [],
  sqlSchema: [{ plan_id: 'p4_ui_plan', table_name: 'users', column_name: 'email', type: 'text' }],
  schemaDocs: [],
  fingerprint: 'fp-p4-ui',
};

describe('Phase 4 Learn, Practice & Revision UI integration', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
    localStorage.clear();
    await commitParsedWorkbook(p4Workbook, { mode: 'fresh' });
  });

  it('completes a CS lesson via checklist + quiz in Learn view', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/learn?lesson=CS01-1']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Java collections' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Check Answers/i }));
    expect(await screen.findByText(/Score: 0 \/ 5/i)).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    for (const cb of checkboxes) {
      await user.click(cb);
    }
    await user.click(screen.getByRole('button', { name: /Mark Lesson Complete/i }));

    await waitFor(async () => {
      const prog = await db.taskProgress.get('p4_ui_plan::CS01-1');
      expect(prog?.status).toBe('completed');
    });
  });

  it('keeps hints hidden initially in Practice DSA view and logs Solved Independently', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/practice?task=D001']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Two Sum' })).toBeInTheDocument();
    expect(screen.queryByText(/Hint 1:/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reveal Hint 1 of 3/i }));
    expect(await screen.findByText(/Hint 1:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Solved Independently/i }));

    await waitFor(async () => {
      const prog = await db.taskProgress.get('p4_ui_plan::D001');
      expect(prog?.status).toBe('solved_independently');
      expect(await db.attempts.count()).toBe(1);
    });
  });

  it('shows post-Apr-30 future revisions in Revision queue', async () => {
    await updateTaskProgressStatus({
      planId: 'p4_ui_plan',
      taskId: 'D001',
      status: 'solved_independently',
      completedDate: '2027-04-30',
      revisionOffsets: [1, 7, 21],
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/revision']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const upcomingBtn = await screen.findByRole('button', { name: /Upcoming \(incl\. Post-Apr 30\)/i });
    await user.click(upcomingBtn);

    expect(await screen.findByText(/Due 2027-05-21/i)).toBeInTheDocument();
  });
});
