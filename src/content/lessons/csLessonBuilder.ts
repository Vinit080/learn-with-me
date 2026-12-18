import type { LessonDocument, RecallQuestion } from '@/domain/types/lesson';

export interface CsLessonSeed {
  id: string;
  title: string;
  prereqs: string[];
  objectives: string[];
  markdown: string;
  codeTitle: string;
  language: string;
  code: string;
  codeExplanation: string;
  tradeoffs: string;
  mermaid: string;
  diagramDesc: string;
  pitfalls: string[];
  qaQuestion: string;
  qaAnswer: string;
  mcqs: Array<{
    prompt: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: string;
  }>;
  exercise: string;
  references?: Array<{ title: string; url: string }>;
}

export function buildCsLesson(seed: CsLessonSeed): LessonDocument {
  const recallQuestions: RecallQuestion[] = seed.mcqs.map((q, idx) => ({
    id: `${seed.id}-q${idx + 1}`,
    ...q,
  }));

  return {
    id: seed.id,
    version: '1.0.0',
    kind: 'cs_lesson',
    title: seed.title,
    prerequisites: seed.prereqs,
    learningObjectives: seed.objectives,
    sections: [
      {
        heading: 'Core Explanation & Engineering Context',
        bodyMarkdown: seed.markdown,
      },
    ],
    workedExamples: [
      {
        title: seed.codeTitle,
        language: seed.language,
        code: seed.code,
        explanation: seed.codeExplanation,
      },
    ],
    complexityOrTradeoffs: seed.tradeoffs,
    diagram: {
      mermaid: seed.mermaid,
      accessibleDescription: seed.diagramDesc,
    },
    pitfalls: seed.pitfalls,
    interviewQA: [{ question: seed.qaQuestion, answer: seed.qaAnswer }],
    recallQuestions,
    exercises: [seed.exercise],
    references: seed.references ?? [
      { title: 'Java Official Learning', url: 'https://dev.java/learn/' },
      { title: 'OWASP & Web Docs', url: 'https://owasp.org/www-project-top-ten/' },
    ],
  };
}
