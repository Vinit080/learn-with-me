import { db, type AscendDatabase } from '@/db/dexie/database';
import { updateTaskProgressStatus } from '@/db/repositories/progressRepository';
import { getTodayKolkataIsoDate, isValidIsoDate } from '@/domain/date';
import type {
  ApplicationRecord,
  ApplicationStage,
  MockFeedbackRecord,
  NoteRecord,
  ProjectEvidenceRecord,
} from '@/domain/types/app';

function validateOptionalHttpsUrl(raw: string | null | undefined, label: string): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${label} must be a valid URL.`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`${label} must use https://.`);
  }
  return parsed.toString();
}

function validateOptionalDate(raw: string | null | undefined, label: string): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  if (!isValidIsoDate(trimmed)) {
    throw new Error(`${label} must be a valid YYYY-MM-DD date.`);
  }
  return trimmed;
}

function validateOptionalScore(raw: number | null | undefined, label: string): number | null {
  if (raw === null || raw === undefined || Number.isNaN(raw)) return null;
  if (!Number.isFinite(raw) || raw < 0 || raw > 10) {
    throw new Error(`${label} score must be between 0 and 10.`);
  }
  return Number(raw.toFixed(1));
}

function validateOptionalLpa(raw: number | null | undefined, label: string): number | null {
  if (raw === null || raw === undefined || Number.isNaN(raw)) return null;
  if (!Number.isFinite(raw) || raw < 0 || raw > 500) {
    throw new Error(`${label} must be a valid non-negative LPA amount.`);
  }
  return Number(raw.toFixed(2));
}

export async function saveProjectEvidence(
  params: {
    planId: string;
    taskId: string;
    nodeId: string;
    githubUrl?: string | null;
    testResults: string;
    benchmarkNotes: string;
    hoursLogged: number;
    blockers: string;
    userAffirmed: boolean;
    revisionOffsets?: number[];
  },
  database: AscendDatabase = db,
): Promise<ProjectEvidenceRecord> {
  const cleanUrl = validateOptionalHttpsUrl(params.githubUrl, 'GitHub URL');
  const hours = Number.isFinite(params.hoursLogged) && params.hoursLogged >= 0
    ? Number(params.hoursLogged.toFixed(2))
    : 0;

  if (params.userAffirmed && !params.testResults.trim() && !cleanUrl) {
    throw new Error(
      'Provide test results or a verified GitHub HTTPS link before affirming milestone completion.',
    );
  }

  const key = `${params.planId}::${params.taskId}`;
  const nowIso = new Date().toISOString();

  const record: ProjectEvidenceRecord = {
    key,
    plan_id: params.planId,
    task_id: params.taskId,
    node_id: params.nodeId,
    github_url: cleanUrl,
    test_results: params.testResults.trim(),
    benchmark_notes: params.benchmarkNotes.trim(),
    hours_logged: hours,
    blockers: params.blockers.trim(),
    user_affirmed: params.userAffirmed,
    updated_at: nowIso,
  };

  await database.projectEvidence.put(record);

  const progressKey = `${params.planId}::${params.taskId}`;
  const existingProgress = await database.taskProgress.get(progressKey);

  if (params.userAffirmed) {
    await updateTaskProgressStatus(
      {
        planId: params.planId,
        taskId: params.taskId,
        status: 'completed',
        evidenceUrl: cleanUrl,
        revisionOffsets: params.revisionOffsets,
      },
      database,
    );
  } else if (existingProgress?.status === 'completed') {
    await updateTaskProgressStatus(
      {
        planId: params.planId,
        taskId: params.taskId,
        status: 'in_progress',
        evidenceUrl: cleanUrl,
      },
      database,
    );
  }

  return record;
}

export async function saveProjectLogNote(
  params: {
    planId: string;
    projectId: string;
    logType: 'decisions' | 'issues' | 'tests';
    title: string;
    markdown: string;
  },
  database: AscendDatabase = db,
): Promise<NoteRecord> {
  const scopeId = `project-log::${params.projectId}::${params.logType}`;
  const existing = await database.notes
    .where('plan_id')
    .equals(params.planId)
    .filter((n) => n.scope_type === 'node' && n.scope_id === scopeId)
    .first();

  const nowIso = new Date().toISOString();
  if (existing?.id !== undefined) {
    const updated: NoteRecord = {
      ...existing,
      title: params.title,
      markdown: params.markdown,
      updated_at: nowIso,
    };
    await database.notes.put(updated);
    return updated;
  }

  const record: NoteRecord = {
    plan_id: params.planId,
    scope_type: 'node',
    scope_id: scopeId,
    title: params.title,
    markdown: params.markdown,
    bookmarked: false,
    updated_at: nowIso,
  };
  const id = await database.notes.add(record);
  return { ...record, id };
}

export async function createApplication(
  params: {
    planId: string;
    company: string;
    role: string;
    location?: string;
    jobUrl?: string | null;
    appliedDate?: string | null;
    stage: ApplicationStage;
    referralContact?: string;
    referralHistory?: string;
    followUpDate?: string | null;
    ctcLpa?: number | null;
    baseLpa?: number | null;
    notes?: string;
  },
  database: AscendDatabase = db,
): Promise<ApplicationRecord> {
  const company = params.company.trim();
  const role = params.role.trim();
  if (!company) throw new Error('Company name is required.');
  if (!role) throw new Error('Role title is required.');

  const jobUrl = validateOptionalHttpsUrl(params.jobUrl, 'Job URL');
  const appliedDate = validateOptionalDate(params.appliedDate, 'Applied date') ??
    (params.stage === 'draft' ? null : getTodayKolkataIsoDate());
  const followUpDate = validateOptionalDate(params.followUpDate, 'Follow-up date');
  const ctcLpa = validateOptionalLpa(params.ctcLpa, 'CTC');
  const baseLpa = validateOptionalLpa(params.baseLpa, 'Base salary');

  const nowIso = new Date().toISOString();
  const record: ApplicationRecord = {
    plan_id: params.planId,
    company,
    role,
    location: (params.location ?? '').trim(),
    job_url: jobUrl,
    applied_date: appliedDate,
    stage: params.stage,
    referral_contact: (params.referralContact ?? '').trim(),
    referral_history: (params.referralHistory ?? '').trim(),
    follow_up_date: followUpDate,
    ctc_lpa: ctcLpa,
    base_lpa: baseLpa,
    notes: (params.notes ?? '').trim(),
    created_at: nowIso,
    updated_at: nowIso,
  };

  const id = await database.applications.add(record);
  return { ...record, id };
}

export async function updateApplication(
  id: number,
  patch: Partial<
    Omit<ApplicationRecord, 'id' | 'plan_id' | 'created_at' | 'updated_at'>
  >,
  database: AscendDatabase = db,
): Promise<ApplicationRecord> {
  const existing = await database.applications.get(id);
  if (!existing) throw new Error('Application record not found.');

  const company = patch.company !== undefined ? patch.company.trim() : existing.company;
  const role = patch.role !== undefined ? patch.role.trim() : existing.role;
  if (!company) throw new Error('Company name cannot be empty.');
  if (!role) throw new Error('Role title cannot be empty.');

  const job_url =
    patch.job_url !== undefined
      ? validateOptionalHttpsUrl(patch.job_url, 'Job URL')
      : existing.job_url;

  const applied_date =
    patch.applied_date !== undefined
      ? validateOptionalDate(patch.applied_date, 'Applied date')
      : existing.applied_date;

  const follow_up_date =
    patch.follow_up_date !== undefined
      ? validateOptionalDate(patch.follow_up_date, 'Follow-up date')
      : existing.follow_up_date;

  const ctc_lpa =
    patch.ctc_lpa !== undefined
      ? validateOptionalLpa(patch.ctc_lpa, 'CTC')
      : existing.ctc_lpa;

  const base_lpa =
    patch.base_lpa !== undefined
      ? validateOptionalLpa(patch.base_lpa, 'Base salary')
      : existing.base_lpa;

  const nextStage = patch.stage ?? existing.stage;
  const normalizedAppliedDate =
    applied_date ?? (nextStage !== 'draft' ? getTodayKolkataIsoDate() : null);

  const updated: ApplicationRecord = {
    ...existing,
    ...patch,
    company,
    role,
    location: patch.location !== undefined ? patch.location.trim() : existing.location,
    job_url,
    applied_date: normalizedAppliedDate,
    follow_up_date,
    ctc_lpa,
    base_lpa,
    referral_contact:
      patch.referral_contact !== undefined
        ? patch.referral_contact.trim()
        : existing.referral_contact,
    referral_history:
      patch.referral_history !== undefined
        ? patch.referral_history.trim()
        : existing.referral_history,
    notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
    updated_at: new Date().toISOString(),
  };

  await database.applications.put(updated);
  return updated;
}

export async function deleteApplication(
  id: number,
  database: AscendDatabase = db,
): Promise<void> {
  await database.applications.delete(id);
}

export async function saveMockFeedback(
  params: {
    planId: string;
    taskId: string | null;
    mockDate?: string;
    title: string;
    dsaScore?: number | null;
    csScore?: number | null;
    projectScore?: number | null;
    communicationScore?: number | null;
    feedback: string;
    nextAction: string;
    markTaskCompleted?: boolean;
    revisionOffsets?: number[];
  },
  database: AscendDatabase = db,
): Promise<MockFeedbackRecord> {
  const title = params.title.trim();
  if (!title) throw new Error('Mock interview title is required.');

  const mockDate = validateOptionalDate(params.mockDate, 'Mock date') ?? getTodayKolkataIsoDate();
  const record: MockFeedbackRecord = {
    plan_id: params.planId,
    task_id: params.taskId,
    mock_date: mockDate,
    title,
    dsa_score: validateOptionalScore(params.dsaScore, 'DSA'),
    cs_score: validateOptionalScore(params.csScore, 'CS fundamentals'),
    project_score: validateOptionalScore(params.projectScore, 'Project deep-dive'),
    communication_score: validateOptionalScore(params.communicationScore, 'Communication'),
    feedback: params.feedback.trim(),
    next_action: params.nextAction.trim(),
    created_at: new Date().toISOString(),
  };

  const id = await database.mockFeedback.add(record);

  if (params.taskId && params.markTaskCompleted) {
    await updateTaskProgressStatus(
      {
        planId: params.planId,
        taskId: params.taskId,
        status: 'completed',
        completedDate: mockDate,
        revisionOffsets: params.revisionOffsets,
      },
      database,
    );
  }

  return { ...record, id };
}

export async function deleteMockFeedback(
  id: number,
  database: AscendDatabase = db,
): Promise<void> {
  await database.mockFeedback.delete(id);
}
