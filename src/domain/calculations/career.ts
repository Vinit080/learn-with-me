import type {
  ApplicationRecord,
  ApplicationStage,
  MockFeedbackRecord,
} from '@/domain/types/app';

export const APPLICATION_STAGE_ORDER: readonly ApplicationStage[] = [
  'draft',
  'applied',
  'oa',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
];

export const SUBMITTED_APPLICATION_STAGES = new Set<ApplicationStage>([
  'applied',
  'oa',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
]);

export const ACTIVE_PIPELINE_STAGES = new Set<ApplicationStage>(['applied', 'oa', 'interview']);

export interface SubmittedApplicationsSummary {
  /** Distinct submitted applications keyed by normalized company + role + applied_date */
  distinctSubmittedCount: number;
  /** Raw submitted rows excluding draft */
  rawSubmittedCount: number;
  /** Draft count excluded from submitted counts */
  draftCount: number;
  /** Number of duplicate submitted entries detected */
  duplicateSubmittedCount: number;
  byStage: Record<ApplicationStage, number>;
}

export function normalizeApplicationKey(app: Pick<ApplicationRecord, 'company' | 'role' | 'applied_date'>): string {
  const company = app.company.trim().toLowerCase().replace(/\s+/g, ' ');
  const role = app.role.trim().toLowerCase().replace(/\s+/g, ' ');
  const date = (app.applied_date ?? '').trim();
  return `${company}::${role}::${date}`;
}

export function summarizeApplications(applications: ApplicationRecord[]): SubmittedApplicationsSummary {
  const byStage: Record<ApplicationStage, number> = {
    draft: 0,
    applied: 0,
    oa: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
    withdrawn: 0,
  };

  const submittedKeys = new Set<string>();
  let rawSubmittedCount = 0;

  for (const app of applications) {
    byStage[app.stage] = (byStage[app.stage] ?? 0) + 1;
    if (SUBMITTED_APPLICATION_STAGES.has(app.stage)) {
      rawSubmittedCount += 1;
      submittedKeys.add(normalizeApplicationKey(app));
    }
  }

  const distinctSubmittedCount = submittedKeys.size;
  return {
    distinctSubmittedCount,
    rawSubmittedCount,
    draftCount: byStage.draft,
    duplicateSubmittedCount: Math.max(0, rawSubmittedCount - distinctSubmittedCount),
    byStage,
  };
}

export function getDueFollowUps(
  applications: ApplicationRecord[],
  todayIso: string,
): ApplicationRecord[] {
  return applications
    .filter(
      (app) =>
        Boolean(app.follow_up_date) &&
        app.follow_up_date! <= todayIso &&
        app.stage !== 'rejected' &&
        app.stage !== 'withdrawn' &&
        app.stage !== 'offer',
    )
    .sort((a, b) => (a.follow_up_date ?? '').localeCompare(b.follow_up_date ?? ''));
}

export function computeMockAverageScore(
  mock: Pick<
    MockFeedbackRecord,
    'dsa_score' | 'cs_score' | 'project_score' | 'communication_score'
  >,
): { average: number | null; scoredDimensions: number } {
  const values = [
    mock.dsa_score,
    mock.cs_score,
    mock.project_score,
    mock.communication_score,
  ].filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  if (values.length === 0) {
    return { average: null, scoredDimensions: 0 };
  }

  const sum = values.reduce((acc, n) => acc + n, 0);
  return {
    average: Number((sum / values.length).toFixed(2)),
    scoredDimensions: values.length,
  };
}

export interface OfferTargetSummary {
  targetCtcLpa: number;
  offerCount: number;
  highestCtcLpa: number | null;
  highestBaseLpa: number | null;
  gapToTargetLpa: number | null;
  targetMet: boolean;
}

export function computeOfferSummary(
  applications: ApplicationRecord[],
  targetCtcLpa: number,
): OfferTargetSummary {
  const offers = applications.filter((a) => a.stage === 'offer');
  const ctcs = offers
    .map((o) => o.ctc_lpa)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const bases = offers
    .map((o) => o.base_lpa)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const highestCtcLpa = ctcs.length > 0 ? Math.max(...ctcs) : null;
  const highestBaseLpa = bases.length > 0 ? Math.max(...bases) : null;
  const gapToTargetLpa =
    highestCtcLpa !== null ? Number(Math.max(0, targetCtcLpa - highestCtcLpa).toFixed(2)) : null;

  return {
    targetCtcLpa,
    offerCount: offers.length,
    highestCtcLpa,
    highestBaseLpa,
    gapToTargetLpa,
    targetMet: highestCtcLpa !== null && highestCtcLpa >= targetCtcLpa,
  };
}
