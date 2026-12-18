import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { AscendDatabase } from '@/db/dexie/database';
import { commitParsedWorkbook } from '@/db/repositories/planRepository';
import { parseAndValidateWorkbookBuffer } from '@/services/workbook/parseWorkbook';

const seedPath = path.resolve(process.cwd(), 'Ascend_Roadmap_Import_v1.xlsx');
const hasLocalSeed = fs.existsSync(seedPath);

describe.skipIf(!hasLocalSeed)('Canonical Ascend_Roadmap_Import_v1.xlsx seed validation', () => {
  it('validates and imports the exact 134d / 91n / 71e / 572t / 16r canonical seed', async () => {
    const fileBuf = fs.readFileSync(seedPath);
    const ab = fileBuf.buffer.slice(fileBuf.byteOffset, fileBuf.byteOffset + fileBuf.byteLength);
    const preview = await parseAndValidateWorkbookBuffer(ab);

    if (!preview.valid) {
      console.error('Validation issues in Ascend_Roadmap_Import_v1.xlsx:', preview.issues.slice(0, 10));
    }

    expect(preview.valid).toBe(true);
    expect(preview.issues).toHaveLength(0);
    expect(preview.counts.days).toBe(134);
    expect(preview.counts.nodes).toBe(91);
    expect(preview.counts.edges).toBe(71);
    expect(preview.counts.tasks).toBe(572);
    expect(preview.counts.dsaTasks).toBe(300);
    expect(preview.counts.sqlTasks).toBe(100);
    expect(preview.counts.csTasks).toBe(120);
    expect(preview.counts.designTasks).toBe(20);
    expect(preview.counts.milestoneTasks).toBe(16);
    expect(preview.counts.mockTasks).toBe(16);
    expect(preview.counts.resources).toBe(16);
    expect(preview.counts.totalApplicationTarget).toBe(300);
    expect(preview.counts.totalPlannedHours).toBe(795);
    expect(preview.dateRange).toEqual({ start: '2026-12-18', end: '2027-04-30' });

    const testDb = new AscendDatabase(`ascend_seed_${Date.now()}`);
    await testDb.open();
    const res = await commitParsedWorkbook(preview.parsed!, { mode: 'fresh' }, testDb);
    expect(res.planId).toBe('vinit-placement-2027');
    expect(await testDb.days.count()).toBe(134);
    expect(await testDb.nodes.count()).toBe(91);
    expect(await testDb.edges.count()).toBe(71);
    expect(await testDb.tasks.count()).toBe(572);
    expect(await testDb.resources.count()).toBe(16);
  });
});
