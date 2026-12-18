import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { db } from '@/db/dexie/database';
import { setActivePlanId } from '@/db/repositories/planRepository';
import { CareerPage } from '@/features/career/CareerPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { useUiStore } from '@/stores/uiStore';

async function seedPhase5Plan() {
  await db.plans.put({
    schema_version: '1.0.0',
    plan_id: 'p-phase5',
    plan_title: 'Phase 5 Plan',
    start_date: '2026-12-18',
    end_date: '2027-04-30',
    target_ctc_lpa: 12,
    target_roles: 'SDE I',
    dsa_language: 'Java',
    time_zone: 'Asia/Kolkata',
    days_count: 134,
    dsa_target: 300,
    sql_target: 100,
    system_design_target: 20,
    application_target: 300,
    mock_target: 16,
    project_milestone_target: 16,
    import_mode: 'canonical',
    revision_offsets_days: [1, 7, 21],
    fingerprint: 'fp5',
    imported_at: new Date().toISOString(),
  });

  await db.nodes.put({
    plan_id: 'p-phase5',
    node_id: 'PROJ-1',
    parent_id: null,
    track: 'projects',
    kind: 'project',
    title: 'EOP Foundation',
    lesson_outline: 'Setup',
    objective: 'Docker & CI',
    resource_ids: [],
    sort_order: 1,
    start_date: '2026-12-18',
    due_date: '2026-12-28',
  });

  await db.tasks.bulkPut([
    {
      plan_id: 'p-phase5',
      task_id: 'P01',
      node_id: 'PROJ-1',
      task_type: 'project_milestone',
      scheduled_date: '2026-12-18',
      due_date: '2026-12-22',
      title: 'EOP repo & monorepo bootstrap',
      instructions: 'Initialize repo with TypeScript + tests',
      difficulty: 'medium',
      estimated_minutes: 90,
      source_ref: '',
      status_default: 'planned',
    },
    {
      plan_id: 'p-phase5',
      task_id: 'M01',
      node_id: 'PROJ-1',
      task_type: 'mock_interview',
      scheduled_date: '2027-01-10',
      due_date: '2027-01-10',
      title: 'Mock Interview 1 — DSA & Core Java',
      instructions: '45 min technical mock',
      difficulty: 'medium',
      estimated_minutes: 60,
      source_ref: '',
      status_default: 'planned',
    },
  ]);

  await setActivePlanId('p-phase5');
}

describe('Phase 5 Projects & Career UI integration', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    useUiStore.setState({ toasts: [], commandPaletteOpen: false });
  });

  it('affirms project milestone P01 in Projects view and persists evidence', async () => {
    await seedPhase5Plan();
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/projects']}>
        <Routes>
          <Route path="/projects" element={<ProjectsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const urlInput = await screen.findByLabelText(/GitHub Repo/i);
    await user.type(urlInput, 'https://github.com/Vinit080/eop');

    const testBox = screen.getByLabelText(/Verified Test Results/i);
    await user.type(testBox, 'vitest 12/12 passing');

    const affirmCheckbox = screen.getByRole('checkbox', {
      name: /Explicit Milestone Affirmation/i,
    });
    await user.click(affirmCheckbox);

    await user.click(screen.getByRole('button', { name: /Save Milestone Evidence/i }));

    await waitFor(async () => {
      const ev = await db.projectEvidence.get('p-phase5::P01');
      expect(ev?.user_affirmed).toBe(true);
      const prog = await db.taskProgress.get('p-phase5::P01');
      expect(prog?.status).toBe('completed');
    });
  });

  it('logs application in Career view, moves Kanban stage cleanly, and tracks distinct count', async () => {
    await seedPhase5Plan();
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/career']}>
        <Routes>
          <Route path="/career" element={<CareerPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const logBtn = await screen.findByRole('button', { name: /Log Application/i });
    await user.click(logBtn);

    await user.type(screen.getByLabelText(/Company/i), 'Atlassian');
    await user.type(screen.getByLabelText(/^Role/i), 'SDE I');
    await user.click(screen.getByRole('button', { name: /Save Application/i }));

    await waitFor(() => {
      expect(screen.getByText('Atlassian')).toBeInTheDocument();
      expect(screen.getByText('1 / 300')).toBeInTheDocument();
    });

    const stageSelect = screen.getByLabelText(/Move Atlassian stage/i);
    await user.selectOptions(stageSelect, 'oa');

    await waitFor(async () => {
      const apps = await db.applications.where('plan_id').equals('p-phase5').toArray();
      expect(apps[0]?.stage).toBe('oa');
    });
  });
});
