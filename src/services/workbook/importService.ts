import { computeReimportDiff } from '@/db/repositories/planRepository';
import type { AscendDatabase } from '@/db/dexie/database';
import type { ImportPreviewResult } from '@/domain/types/plan';
import {
  parseAndValidateWorkbookBuffer,
  validateWorkbookFileMeta,
} from '@/services/workbook/parseWorkbook';
import type { WorkerParseResponse } from '@/services/workbook/workbookWorker';

function parseWithWorkerOrFallback(buffer: ArrayBuffer): Promise<ImportPreviewResult> {
  // Use Web Worker when running in browser with module workers supported
  if (typeof Worker !== 'undefined') {
    return new Promise<ImportPreviewResult>((resolve, reject) => {
      try {
        const worker = new Worker(
          new URL('./workbookWorker.ts', import.meta.url),
          { type: 'module' },
        );
        const id = `parse-${Date.now()}`;
        const cleanup = () => worker.terminate();

        worker.onmessage = (event: MessageEvent<WorkerParseResponse>) => {
          if (event.data.id !== id) return;
          cleanup();
          if (event.data.error) {
            reject(new Error(event.data.error));
          } else if (event.data.result) {
            resolve(event.data.result);
          } else {
            reject(new Error('Workbook worker returned an empty response.'));
          }
        };

        worker.onerror = () => {
          cleanup();
          // Fallback to main-thread parse if worker failed to instantiate (e.g. restrictive CSP/bundler)
          parseAndValidateWorkbookBuffer(buffer).then(resolve, reject);
        };

        worker.postMessage({ id, buffer }, [buffer.slice(0)]);
      } catch {
        parseAndValidateWorkbookBuffer(buffer).then(resolve, reject);
      }
    });
  }

  return parseAndValidateWorkbookBuffer(buffer);
}

export async function previewWorkbookFile(
  file: File,
  database?: AscendDatabase,
): Promise<ImportPreviewResult> {
  const fileError = validateWorkbookFileMeta(file.name, file.size);
  if (fileError) {
    return {
      valid: false,
      issues: [
        {
          severity: 'error',
          sheet: '(file)',
          row: 1,
          column: 'filename',
          value: file.name,
          message: fileError,
          suggestion: 'Choose a valid .xlsx workbook under 10 MiB.',
        },
      ],
      parsed: null,
      counts: {
        days: 0,
        nodes: 0,
        edges: 0,
        tasks: 0,
        resources: 0,
        sqlSchemaColumns: 0,
        dsaTasks: 0,
        sqlTasks: 0,
        csTasks: 0,
        designTasks: 0,
        milestoneTasks: 0,
        mockTasks: 0,
        totalPlannedHours: 0,
        totalApplicationTarget: 0,
      },
      dateRange: null,
      reimportDiff: null,
    };
  }

  const buffer = await file.arrayBuffer();
  const preview = await parseWithWorkerOrFallback(buffer);

  if (preview.valid && preview.parsed) {
    preview.reimportDiff = await computeReimportDiff(preview.parsed, database);
  }

  return preview;
}
