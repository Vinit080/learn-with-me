import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/db/dexie/database';
import {
  createApplication,
  saveMockFeedback,
  saveProjectEvidence,
  updateApplication,
} from '@/db/repositories/careerRepository';
import {
  computeMockAverageScore,
  computeOfferSummary,
  getDueFollowUps,
  summarizeApplications,
} from '@/domain/calculations/career';

describe('Phase 5 Projects, Career & Mock Interview Rules', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it('requires explicit affirmation + evidence before completing project milestones and rejects unsafe URLs', async () => {
    await expect(
      saveProjectEvidence({
        planId: 'p1',
        taskId: 'P01',
        nodeId: 'PROJ-1',
        githubUrl: 'javascript:alert(1)',
        testResults: 'passed',
        benchmarkNotes: '',
        hoursLogged: 2,
        blockers: '',
        userAffirmed: true,
      }),
    ).rejects.toThrow(/valid URL|https/i);

    await expect(
      saveProjectEvidence({
        planId: 'p1',
        taskId: 'P01',
        nodeId: 'PROJ-1',
        githubUrl: '',
        testResults: '   ',
        benchmarkNotes: '',
        hoursLogged: 2,
        blockers: '',
        userAffirmed: true,
      }),
    ).rejects.toThrow(/evidence|affirm/i);

    // Unaffirmed draft saves without inflating completion
    await saveProjectEvidence({
      planId: 'p1',
      taskId: 'P01',
      nodeId: 'PROJ-1',
      githubUrl: 'https://github.com/Vinit080/eop',
      testResults: 'WIP tests',
      benchmarkNotes: '',
      hoursLogged: 1.5,
      blockers: '',
      userAffirmed: false,
    });
    expect(await db.taskProgress.get('p1::P01')).toBeUndefined();

    // Affirmed evidence marks completed + schedules spaced repetition
    await saveProjectEvidence({
      planId: 'p1',
      taskId: 'P01',
      nodeId: 'PROJ-1',
      githubUrl: 'https://github.com/Vinit080/eop',
      testResults: '18/18 unit + integration tests passed',
      benchmarkNotes: 'Measured local docker compose boot: 3.1s',
      hoursLogged: 4,
      blockers: '',
      userAffirmed: true,
      revisionOffsets: [1, 7, 21],
    });
    const prog = await db.taskProgress.get('p1::P01');
    expect(prog?.status).toBe('completed');
    expect(prog?.evidence_url).toBe('https://github.com/Vinit080/eop');
  });

  it('excludes drafts and deduplicates duplicate submitted applications cleanly', async () => {
    await createApplication({
      planId: 'p1',
      company: 'Acme Corp',
      role: 'SDE I',
      stage: 'draft',
    });
    const a1 = await createApplication({
      planId: 'p1',
      company: 'Razorpay',
      role: 'Backend SDE I',
      stage: 'applied',
      appliedDate: '2027-02-01',
      followUpDate: '2027-02-05',
    });
    // Exact duplicate submitted row
    await createApplication({
      planId: 'p1',
      company: '  razorpay ',
      role: 'Backend  SDE I',
      stage: 'oa',
      appliedDate: '2027-02-01',
    });
    await createApplication({
      planId: 'p1',
      company: 'Zerodha',
      role: 'Full-Stack SDE',
      stage: 'offer',
      appliedDate: '2027-02-10',
      ctcLpa: 13.5,
      baseLpa: 12,
    });

    const apps = await db.applications.where('plan_id').equals('p1').toArray();
    const summary = summarizeApplications(apps);
    expect(summary.draftCount).toBe(1);
    expect(summary.rawSubmittedCount).toBe(3);
    expect(summary.distinctSubmittedCount).toBe(2);
    expect(summary.duplicateSubmittedCount).toBe(1);

    const due = getDueFollowUps(apps, '2027-02-06');
    expect(due.map((d) => d.id)).toEqual([a1.id]);

    const offerSummary = computeOfferSummary(apps, 12);
    expect(offerSummary.offerCount).toBe(1);
    expect(offerSummary.highestCtcLpa).toBe(13.5);
    expect(offerSummary.targetMet).toBe(true);
    expect(offerSummary.gapToTargetLpa).toBe(0);

    await updateApplication(a1.id!, { stage: 'interview' });
    const updated = await db.applications.get(a1.id!);
    expect(updated?.stage).toBe('interview');
  });

  it('computes mock interview rubric averages strictly across scored dimensions', async () => {
    const mock = await saveMockFeedback({
      planId: 'p1',
      taskId: 'M01',
      mockDate: '2027-01-15',
      title: 'DSA + Core Java Mock 1',
      dsaScore: 8,
      csScore: 9,
      projectScore: null,
      communicationScore: null,
      feedback: 'Strong array/hashing patterns',
      nextAction: 'Practice graph shortest paths',
      markTaskCompleted: true,
    });

    const avg = computeMockAverageScore(mock);
    expect(avg.scoredDimensions).toBe(2);
    expect(avg.average).toBe(8.5);

    const unscored = computeMockAverageScore({
      dsa_score: null,
      cs_score: null,
      project_score: null,
      communication_score: null,
    });
    expect(unscored.scoredDimensions).toBe(0);
    expect(unscored.average).toBeNull();

    const m01Progress = await db.taskProgress.get('p1::M01');
    expect(m01Progress?.status).toBe('completed');
  });
});
