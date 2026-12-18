import { parseAndValidateWorkbookBuffer } from '@/services/workbook/parseWorkbook';
import type { ImportPreviewResult } from '@/domain/types/plan';

export interface WorkerParseRequest {
  id: string;
  buffer: ArrayBuffer;
}

export interface WorkerParseResponse {
  id: string;
  result?: ImportPreviewResult;
  error?: string;
}

self.onmessage = async (event: MessageEvent<WorkerParseRequest>) => {
  const { id, buffer } = event.data;
  try {
    const result = await parseAndValidateWorkbookBuffer(buffer);
    const response: WorkerParseResponse = { id, result };
    self.postMessage(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to parse workbook in worker.';
    const response: WorkerParseResponse = { id, error: message };
    self.postMessage(response);
  }
};
