import * as XLSX from 'xlsx';
import { MAX_WORKBOOK_BYTES } from '@/domain/schemas/workbook';
import type { ImportPreviewResult } from '@/domain/types/plan';
import {
  type RawSheetData,
  type RawWorkbookSheets,
  validateRawWorkbook,
} from '@/services/workbook/validateWorkbook';

export function validateWorkbookFileMeta(fileName: string, byteLength: number): string | null {
  const lower = fileName.trim().toLowerCase();
  if (!lower.endsWith('.xlsx')) {
    return 'Unsupported file type. Please select a canonical .xlsx workbook.';
  }
  if (byteLength <= 0) {
    return 'The selected workbook file is empty.';
  }
  if (byteLength > MAX_WORKBOOK_BYTES) {
    return `Workbook exceeds maximum allowed size of ${Math.round(MAX_WORKBOOK_BYTES / (1024 * 1024))} MiB.`;
  }
  return null;
}

export function extractRawSheetsFromArrayBuffer(buffer: ArrayBuffer): RawWorkbookSheets {
  const bytes = new Uint8Array(buffer);
  const workbook = XLSX.read(bytes, {
    type: 'array',
    cellFormula: true,
    cellHTML: false,
    cellNF: false,
    cellStyles: false,
    cellDates: false,
  });

  const rawSheets: RawWorkbookSheets = {};

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet || !worksheet['!ref']) {
      rawSheets[sheetName] = { headers: [], rows: [] };
      continue;
    }

    const range = XLSX.utils.decode_range(worksheet['!ref']);
    const headerRow = range.s.r;
    const colToHeader = new Map<number, string>();
    const headers: string[] = [];

    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const addr = XLSX.utils.encode_cell({ r: headerRow, c });
      const cell = worksheet[addr] as XLSX.CellObject | undefined;
      const headerText = cell?.v !== undefined && cell?.v !== null ? String(cell.v).trim() : '';
      if (headerText) {
        colToHeader.set(c, headerText);
        headers.push(headerText);
      }
    }

    const rows: RawSheetData['rows'] = [];
    for (let r = headerRow + 1; r <= range.e.r; r += 1) {
      const cells: Record<string, unknown> = {};
      const formulaColumns: string[] = [];
      let hasAnyValue = false;

      for (const [c, header] of colToHeader.entries()) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = worksheet[addr] as XLSX.CellObject | undefined;
        if (!cell) {
          cells[header] = '';
          continue;
        }
        if (cell.f) {
          formulaColumns.push(header);
        }
        const rawVal = cell.v;
        if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
          hasAnyValue = true;
        }
        cells[header] = typeof rawVal === 'string' ? rawVal.trim() : rawVal ?? '';
      }

      if (hasAnyValue || formulaColumns.length > 0) {
        rows.push({
          rowNumber: r + 1,
          cells,
          formulaColumns,
        });
      }
    }

    rawSheets[sheetName] = { headers, rows };
  }

  return rawSheets;
}

export async function parseAndValidateWorkbookBuffer(
  buffer: ArrayBuffer,
): Promise<ImportPreviewResult> {
  const rawSheets = extractRawSheetsFromArrayBuffer(buffer);
  return validateRawWorkbook(rawSheets);
}
