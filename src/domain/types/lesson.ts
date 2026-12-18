export type LessonKind =
  | 'cs_lesson'
  | 'dsa_module'
  | 'sql_module'
  | 'system_design'
  | 'project_milestone';

export interface LessonSection {
  heading: string;
  bodyMarkdown: string;
}

export interface WorkedExample {
  title: string;
  language: string;
  code: string;
  explanation: string;
}

export interface RecallQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface InterviewQA {
  question: string;
  answer: string;
}

export interface LessonDiagram {
  mermaid: string;
  accessibleDescription: string;
}

export interface DesignCaseSpec {
  requirements: string[];
  capacityAssumptions: string[];
  apiEndpoints: string[];
  schemaOverview: string[];
  failureModes: string[];
  tradeoffs: string[];
  rubric: string[];
}

export interface MilestoneCaseSpec {
  steps: string[];
  acceptanceTests: string[];
  measurableEvidence: string[];
  documentationTemplate: string;
}

export interface LessonDocument {
  id: string; // matches canonical task_id or node_id
  version: '1.0.0';
  kind: LessonKind;
  title: string;
  prerequisites: string[];
  learningObjectives: string[];
  sections: LessonSection[];
  workedExamples: WorkedExample[];
  complexityOrTradeoffs: string;
  diagram?: LessonDiagram;
  pitfalls: string[];
  interviewQA: InterviewQA[];
  recallQuestions: RecallQuestion[]; // 5 to 10 questions
  exercises: string[];
  references: Array<{ title: string; url: string }>;
  designSpec?: DesignCaseSpec;
  milestoneSpec?: MilestoneCaseSpec;
}

export interface DsaProblemGuidance {
  taskId: string;
  patternHint: string;
  edgeCases: string[];
  hints: [string, string, string];
  targetComplexity: string;
}

export interface SqlExerciseVerification {
  taskId: string;
  sampleStarterSql: string;
  verificationSql?: string; // Reference SELECT used to verify deterministic expected rows in scratch DB
  explanation: string;
}
