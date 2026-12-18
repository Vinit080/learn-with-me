import { z } from 'zod';
import { db, type AscendDatabase } from '@/db/dexie/database';
import type { AscendBackupPayload } from '@/domain/types/app';

const backupPayloadSchema = z.object({
  backup_schema_version: z.literal('1.0.0'),
  app: z.literal('ascend'),
  exported_at: z.string().min(1),
  plans: z.array(z.record(z.string(), z.unknown())),
  days: z.array(z.record(z.string(), z.unknown())),
  nodes: z.array(z.record(z.string(), z.unknown())),
  edges: z.array(z.record(z.string(), z.unknown())),
  tasks: z.array(z.record(z.string(), z.unknown())),
  resources: z.array(z.record(z.string(), z.unknown())),
  sqlSchema: z.array(z.record(z.string(), z.unknown())),
  taskProgress: z.array(z.record(z.string(), z.unknown())),
  attempts: z.array(z.record(z.string(), z.unknown())),
  studySessions: z.array(z.record(z.string(), z.unknown())),
  reviews: z.array(z.record(z.string(), z.unknown())),
  flashcards: z.array(z.record(z.string(), z.unknown())),
  notes: z.array(z.record(z.string(), z.unknown())),
  projectEvidence: z.array(z.record(z.string(), z.unknown())),
  applications: z.array(z.record(z.string(), z.unknown())),
  mockFeedback: z.array(z.record(z.string(), z.unknown())),
  prerequisiteOverrides: z.array(z.record(z.string(), z.unknown())),
  preferences: z.array(z.record(z.string(), z.unknown())),
  importHistory: z.array(z.record(z.string(), z.unknown())),
});

export async function exportDatabaseBackup(
  database: AscendDatabase = db,
): Promise<AscendBackupPayload> {
  const [
    plans,
    days,
    nodes,
    edges,
    tasks,
    resources,
    sqlSchema,
    taskProgress,
    attempts,
    studySessions,
    reviews,
    flashcards,
    notes,
    projectEvidence,
    applications,
    mockFeedback,
    prerequisiteOverrides,
    preferences,
    importHistory,
  ] = await Promise.all([
    database.plans.toArray(),
    database.days.toArray(),
    database.nodes.toArray(),
    database.edges.toArray(),
    database.tasks.toArray(),
    database.resources.toArray(),
    database.sqlSchema.toArray(),
    database.taskProgress.toArray(),
    database.attempts.toArray(),
    database.studySessions.toArray(),
    database.reviews.toArray(),
    database.flashcards.toArray(),
    database.notes.toArray(),
    database.projectEvidence.toArray(),
    database.applications.toArray(),
    database.mockFeedback.toArray(),
    database.prerequisiteOverrides.toArray(),
    database.preferences.toArray(),
    database.importHistory.toArray(),
  ]);

  return {
    backup_schema_version: '1.0.0',
    app: 'ascend',
    exported_at: new Date().toISOString(),
    plans,
    days,
    nodes,
    edges,
    tasks,
    resources,
    sqlSchema,
    taskProgress,
    attempts,
    studySessions,
    reviews,
    flashcards,
    notes,
    projectEvidence,
    applications,
    mockFeedback,
    prerequisiteOverrides,
    preferences,
    importHistory,
  };
}

export function validateBackupJson(rawText: string): {
  valid: boolean;
  payload: AscendBackupPayload | null;
  error?: string;
} {
  try {
    const parsedJson = JSON.parse(rawText) as unknown;
    const result = backupPayloadSchema.safeParse(parsedJson);
    if (!result.success) {
      return {
        valid: false,
        payload: null,
        error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      };
    }
    return { valid: true, payload: result.data as unknown as AscendBackupPayload };
  } catch (err) {
    return {
      valid: false,
      payload: null,
      error: err instanceof Error ? err.message : 'Invalid JSON backup file.',
    };
  }
}

export async function restoreDatabaseBackup(
  payload: AscendBackupPayload,
  database: AscendDatabase = db,
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.plans,
      database.days,
      database.nodes,
      database.edges,
      database.tasks,
      database.resources,
      database.sqlSchema,
      database.taskProgress,
      database.attempts,
      database.studySessions,
      database.reviews,
      database.flashcards,
      database.notes,
      database.projectEvidence,
      database.applications,
      database.mockFeedback,
      database.prerequisiteOverrides,
      database.preferences,
      database.importHistory,
    ],
    async () => {
      await Promise.all([
        database.plans.clear(),
        database.days.clear(),
        database.nodes.clear(),
        database.edges.clear(),
        database.tasks.clear(),
        database.resources.clear(),
        database.sqlSchema.clear(),
        database.taskProgress.clear(),
        database.attempts.clear(),
        database.studySessions.clear(),
        database.reviews.clear(),
        database.flashcards.clear(),
        database.notes.clear(),
        database.projectEvidence.clear(),
        database.applications.clear(),
        database.mockFeedback.clear(),
        database.prerequisiteOverrides.clear(),
        database.preferences.clear(),
        database.importHistory.clear(),
      ]);

      await Promise.all([
        database.plans.bulkPut(payload.plans as never[]),
        database.days.bulkPut(payload.days as never[]),
        database.nodes.bulkPut(payload.nodes as never[]),
        database.edges.bulkPut(payload.edges as never[]),
        database.tasks.bulkPut(payload.tasks as never[]),
        database.resources.bulkPut(payload.resources as never[]),
        database.sqlSchema.bulkPut(payload.sqlSchema as never[]),
        database.taskProgress.bulkPut(payload.taskProgress),
        database.attempts.bulkPut(payload.attempts),
        database.studySessions.bulkPut(payload.studySessions),
        database.reviews.bulkPut(payload.reviews),
        database.flashcards.bulkPut(payload.flashcards),
        database.notes.bulkPut(payload.notes),
        database.projectEvidence.bulkPut(payload.projectEvidence),
        database.applications.bulkPut(payload.applications),
        database.mockFeedback.bulkPut(payload.mockFeedback),
        database.prerequisiteOverrides.bulkPut(payload.prerequisiteOverrides),
        database.preferences.bulkPut(payload.preferences),
        database.importHistory.bulkPut(payload.importHistory as never[]),
      ]);
    },
  );
}

export async function resetAllLocalData(database: AscendDatabase = db): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear();
    }
  });
}

export function triggerJsonDownload(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
