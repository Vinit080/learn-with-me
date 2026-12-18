import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { AscendDatabase } from '@/db/dexie/database';
import {
  computeNextFlashcardSchedule,
  recordPracticeAttempt,
  updateReviewDecision,
} from '@/db/repositories/practiceRepository';
import type { FlashcardRecord } from '@/domain/types/app';
import {
  computeLessonCoverage,
  getAllLessons,
  searchLocalKnowledge,
} from '@/services/lessons/lessonRegistry';
import { renderSafeMarkdownHtml } from '@/services/lessons/markdownSanitizer';
import { parseAndValidateWorkbookBuffer } from '@/services/workbook/parseWorkbook';

describe('Phase 4 Lesson Coverage, Sanitization, Practice & Spaced Repetition', () => {
  let testDb: AscendDatabase;

  beforeEach(async () => {
    testDb = new AscendDatabase(`ascend_p4_${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  it('authors complete verified content (251 lessons) with 5-10 recall MCQs per lesson', () => {
    const lessons = getAllLessons();
    expect(lessons.length).toBe(251); // 13 DSA + 10 SQL + 120 CS + 20 Design + 16 Milestones + 72 Advanced Role Lessons

    for (const lesson of lessons) {
      expect(lesson.version).toBe('1.0.0');
      expect(lesson.sections.length).toBeGreaterThanOrEqual(1);
      expect(lesson.workedExamples.length).toBeGreaterThanOrEqual(1);
      expect(lesson.pitfalls.length).toBeGreaterThanOrEqual(1);
      expect(lesson.interviewQA.length).toBeGreaterThanOrEqual(1);
      expect(lesson.recallQuestions.length).toBeGreaterThanOrEqual(5);
      expect(lesson.recallQuestions.length).toBeLessThanOrEqual(10);
      for (const q of lesson.recallQuestions) {
        expect(q.explanation.length).toBeGreaterThan(5);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThanOrEqual(3);
      }
    }
  });

  it('covers 100% of CS, DSA modules, SQL modules, Design cases, and Milestones in canonical workbook', async () => {
    const seedPath = path.resolve(process.cwd(), 'Ascend_Roadmap_Import_v1.xlsx');
    if (!fs.existsSync(seedPath)) return;

    const fileBuf = fs.readFileSync(seedPath);
    const ab = fileBuf.buffer.slice(fileBuf.byteOffset, fileBuf.byteOffset + fileBuf.byteLength);
    const preview = await parseAndValidateWorkbookBuffer(ab);
    expect(preview.parsed).not.toBeNull();

    const coverage = computeLessonCoverage(
      preview.parsed!.nodes,
      preview.parsed!.tasks,
    );
    expect(coverage.csCovered).toBe(120);
    expect(coverage.csTotal).toBe(120);
    expect(coverage.dsaModulesCovered).toBe(13);
    expect(coverage.sqlModulesCovered).toBe(10);
    expect(coverage.designCovered).toBe(20);
    expect(coverage.milestonesCovered).toBe(16);
  });

  it('strips raw HTML, script tags, and unsafe javascript: links from Markdown', () => {
    const dirty =
      '# Safe\n\n<script>alert(1)</script>\n\nIntro <img src=x onerror=alert(2)> [click](javascript:alert(3)) [docs](https://dev.java/learn/)';
    const html = renderSafeMarkdownHtml(dirty);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="https://dev.java/learn/"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('records DSA attempts without inflating solve status and keeps revision state separate', async () => {
    await recordPracticeAttempt(
      {
        planId: 'p1',
        taskId: 'D001',
        outcome: 'attempted',
        durationSeconds: 600,
        codeLanguage: 'java',
        codeSnapshot: 'class Solution {}',
        notes: 'Tried brute force',
        attemptDate: '2026-12-18',
      },
      testDb,
    );

    await recordPracticeAttempt(
      {
        planId: 'p1',
        taskId: 'D001',
        outcome: 'solved_independently',
        durationSeconds: 900,
        codeLanguage: 'java',
        codeSnapshot: 'class Solution { /* HashMap */ }',
        notes: 'Optimal O(n)',
        attemptDate: '2026-12-18',
        revisionOffsets: [1, 7, 21],
      },
      testDb,
    );

    const attempts = await testDb.attempts.toArray();
    expect(attempts).toHaveLength(2);
    const prog = await testDb.taskProgress.get('p1::D001');
    expect(prog?.status).toBe('solved_independently');

    const revs = await testDb.reviews.toArray();
    expect(revs).toHaveLength(3);
    await updateReviewDecision(
      { reviewId: revs[0]!.id!, decision: 'snoozed', snoozeToDate: '2026-12-20' },
      testDb,
    );
    const progAfterReview = await testDb.taskProgress.get('p1::D001');
    expect(progAfterReview?.status).toBe('solved_independently');
  });

  it('schedules flashcards transparently using civil dates', () => {
    const baseCard: FlashcardRecord = {
      id: 1,
      plan_id: 'p1',
      node_id: 'CS01-1',
      task_id: null,
      front: 'Q',
      back: 'A',
      ease_factor: 2.5,
      interval_days: 1,
      repetitions: 0,
      due_date: '2027-04-30',
      last_reviewed_at: null,
    };

    const good1 = computeNextFlashcardSchedule({
      card: baseCard,
      rating: 'good',
      todayDate: '2027-04-30',
    });
    expect(good1.due_date).toBe('2027-05-01');
    expect(good1.interval_days).toBe(1);

    const good2 = computeNextFlashcardSchedule({
      card: { ...baseCard, ...good1 },
      rating: 'good',
      todayDate: '2027-05-01',
    });
    expect(good2.interval_days).toBe(6);
    expect(good2.due_date).toBe('2027-05-07');
  });

  it('searches across authored lessons, notes, tasks, and resources locally', () => {
    const hits = searchLocalKnowledge({
      query: 'ArrayDeque',
      tasks: [],
      resources: [],
      notes: [
        {
          id: 1,
          plan_id: 'p1',
          scope_type: 'general',
          scope_id: 'g1',
          title: 'Stack note',
          markdown: 'Prefer ArrayDeque over Stack',
          bookmarked: true,
          updated_at: '2026-12-18T10:00:00Z',
        },
      ],
    });
    expect(hits.some((h) => h.kind === 'lesson' && h.id === 'CS01-1')).toBe(true);
    expect(hits.some((h) => h.kind === 'note')).toBe(true);
  });
});
